#!/usr/bin/env node

/** Gera Compose, stack Swarm e automação Ansible para o sistema do usuário. */

import { chmod, lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import process from "node:process";

const STABLE_SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const SUPPORTED_PROXIES = new Set(["cloudflare-tunnel", "external"]);
const SUPPORTED_STACKS = new Set(["php", "go", "rust"]);

/** Analisa os argumentos obrigatórios do gerador. */
function parseArguments(values) {
  let project;
  let image;
  let proxy = "cloudflare-tunnel";
  let stack;
  let pipeline = false;
  let force = false;
  for (let index = 0; index < values.length; index += 1) {
    if (values[index] === "--project") project = values[index + 1];
    if (values[index] === "--image") image = values[index + 1];
    if (values[index] === "--proxy") proxy = values[index + 1];
    if (values[index] === "--stack") {
      stack = values[++index];
      if (!SUPPORTED_STACKS.has(stack)) throw new Error("Informe --stack php, go ou rust.");
    }
    if (values[index] === "--pipeline") pipeline = true;
    if (values[index] === "--force") force = true;
  }
  if (!project || !image) throw new Error("Informe --project e --image.");
  if (image.includes("@") || image.split("/").at(-1).includes(":")) {
    throw new Error("Informe --image sem tag ou digest.");
  }
  if (!SUPPORTED_PROXIES.has(proxy)) {
    throw new Error("Informe --proxy cloudflare-tunnel ou --proxy external.");
  }
  return { image, project: resolve(project), proxy, stack, pipeline, force };
}

/** Consulta o destino sem seguir links simbólicos. */
async function destinationInfo(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
}

/** Lê um manifesto opcional sem ocultar falhas de leitura. */
async function readManifest(project, name) {
  try {
    return await readFile(resolve(project, name), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
}

/** Identifica a dependência nos blocos require do go.mod. */
function requiresLaravelGo(manifest) {
  const source = manifest.replace(/\/\/[^\r\n]*/g, "");
  const laravelModule = /^[ \t]*(?:"go\.laravel\.com"|go\.laravel\.com)[ \t]+v\S+/m;
  return [...source.matchAll(/^[ \t]*require[ \t]+(\([^)]*\)|[^\r\n]+)/gm)]
    .some(([, block]) => laravelModule.test(block.replace(/^\(|\)$/g, "")));
}

/** Lê as tabelas de pacote e dependências necessárias do Cargo.toml. */
function readCargoManifest(manifest) {
  let packageFields = "";
  let requiresLaravel = false;
  const tables = manifest.split(/^[ \t]*\[([^\]\r\n]+)\][ \t]*(?:#[^\r\n]*)?\r?$/m);
  for (let index = 1; index < tables.length; index += 2) {
    const table = tables[index].trim();
    const fields = tables[index + 1];
    if (table === "package") packageFields = fields;
    const dependency = table.match(/^(?:(?:workspace|target\..+)\.)?(?:dependencies|dev-dependencies|build-dependencies)(?:\.(.+))?$/);
    if (!dependency) continue;
    const [, name] = dependency;
    const alias = /(?:^|[{,])[ \t]*package[ \t]*=[ \t]*(?:"laravel-rust"|'laravel-rust')/m;
    if (name) {
      requiresLaravel ||= /^["']?laravel-rust["']?$/.test(name) || alias.test(fields);
    } else {
      const inline = fields.matchAll(/^[ \t]*[^#[\r\n=]+=[ \t]*(\{[^}\r\n]*\})/gm);
      requiresLaravel ||= /^[ \t]*["']?laravel-rust["']?[ \t]*=/m.test(fields)
        || [...inline].some(([, value]) => alias.test(value));
    }
  }
  const name = packageFields.match(/^[ \t]*name[ \t]*=[ \t]*["']([A-Za-z0-9_-]+)["'][ \t]*(?:#.*)?$/m)?.[1];
  const version = packageFields.match(/^[ \t]*rust-version[ \t]*=[ \t]*["'](\d+\.\d+(?:\.\d+)?)["'][ \t]*(?:#.*)?$/m)?.[1];
  return { name, version, requiresLaravel };
}

/** Seleciona o runtime dando precedência à opção explícita e ao artisan. */
async function selectRuntime(project, stack) {
  if (stack === "php" || (!stack && (await destinationInfo(resolve(project, "artisan"))))) return undefined;
  if (stack !== "rust") {
    const manifest = await readManifest(project, "go.mod");
    if (stack === "go" || requiresLaravelGo(manifest)) {
      const version = manifest.match(/^[ \t]*go[ \t]+(\d+\.\d+(?:\.\d+)?)(?=[ \t\r\n]|$)/m)?.[1] ?? "1.27";
      return {
        compilerImage: "golang:" + version + "-bookworm",
        build: "RUN go build -o app .",
        binary: "app",
        binaryPath: "app",
        resources: "",
      };
    }
  }

  const cargo = readCargoManifest(await readManifest(project, "Cargo.toml"));
  if (stack !== "rust" && !cargo.requiresLaravel) return undefined;
  if (!cargo.name) throw new Error('Informe name em [package] no Cargo.toml para gerar o deploy Rust.');
  return {
    compilerImage: cargo.version ? "rust:" + cargo.version + "-bookworm" : "rust:bookworm",
    build: "ENV CARGO_TARGET_DIR=/app/target\nRUN cargo build --release",
    binary: cargo.name,
    binaryPath: "target/release/" + cargo.name,
    resources: "COPY --from=compiler --chown=app:app /app/resources ./resources\n",
  };
}

/** Valida todos os destinos antes de escrever o primeiro arquivo. */
async function writeScaffold(project, files, force) {
  for (const relative of Object.keys(files)) {
    const destination = await destinationInfo(resolve(project, relative));
    if (destination && (!force || !destination.isFile())) {
      throw new Error(`Arquivo existente não foi alterado: ${relative}`);
    }
  }
  for (const [relative, content] of Object.entries(files)) {
    const destination = resolve(project, relative);
    let rendered = content.replace(
      'base_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)',
      'base_dir=$(dirname -- "$0")\nbase_dir=$(cd "$base_dir" && pwd)',
    ).replace(
      "        shell: /usr/sbin/nologin\n\n    - name: Criar diretório da aplicação",
      "        shell: /bin/bash\n        password_lock: true\n\n" +
        "    - name: Sincronizar chaves públicas do controlador\n" +
        "      ansible.builtin.import_tasks: keys.yml\n\n" +
        "    - name: Criar diretório da aplicação",
    ).replace(
      "  check)\n    require_inventory\n    exec ansible all -i \"$inventory\" -m ping",
      "  check|check-hosts)\n    require_inventory\n" +
        "    exec node \"$base_dir/ansible/check-hosts.mjs\" --inventory \"$inventory\"",
    ).replace(
      "  keys)\n",
      "  keys|sync-keys)\n",
    ).replace(
      "  keys|sync-keys)\n    require_inventory\n" +
        "    exec ansible-playbook",
      "  keys|sync-keys)\n    require_inventory\n" +
        "    node \"$base_dir/ansible/check-hosts.mjs\" --inventory \"$inventory\"\n" +
        "    exec ansible-playbook",
    ).replace(
      "    ansible all -i \"$inventory\" -m ping\n" +
        "    exec ansible-playbook",
      "    node \"$base_dir/ansible/check-hosts.mjs\" --inventory \"$inventory\"\n" +
        "    exec ansible-playbook",
    ).replace(
      "Uso: ./deploy {check|secrets|keys|run}",
      "Uso: ./deploy {check-hosts|secrets|sync-keys|run}",
    ).replaceAll(
      "grupo de serviço app",
      "grupo de serviço deploy",
    ).replaceAll(
      "usuário de serviço app",
      "usuário de serviço deploy",
    ).replaceAll(
      "        name: app\n",
      '        name: "{{ deploy_user }}"\n',
    ).replaceAll(
      "        group: app\n",
      '        group: "{{ deploy_user }}"\n',
    ).replaceAll(
      "        owner: app\n",
      '        owner: "{{ deploy_user }}"\n',
    );
    if (relative === "ansible/sync-keys.yml") {
      rendered = rendered.replace(
        "        groups: docker\n        append: true\n",
        "",
      );
    }
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, rendered, { encoding: "utf8", flag: force ? "w" : "wx" });
    if (relative.endsWith(".sh") || relative === "deploy") {
      await chmod(destination, 0o755);
    }
  }
}

/** Renderiza o Compose local ou a stack Swarm para o binário compilado. */
function compiledServices(image, binary, appUrl) {
  const production = appUrl !== undefined;
  const healthcheck = `    healthcheck:
      test: ["CMD", "curl", "--fail", "--silent", "--show-error", "--noproxy", "*", "http://127.0.0.1:8000/up"]
      interval: ${production ? "10s" : "30s"}
      timeout: 5s
      retries: 3
      start_period: 15s
`;
  const services = [
    { name: "app", args: [], replicas: 2, order: "start-first" },
    { name: "worker", args: ["queue:work"], replicas: 1, order: "stop-first" },
    { name: "scheduler", args: ["schedule:work"], replicas: 1, order: "stop-first" },
  ];
  return "services:\n" + services.map(({ name, args, replicas, order }) => {
    const web = name === "app";
    const command = JSON.stringify(["./" + binary, ...args]);
    const service = `  ${name}:
    image: "${image}"
    command: ${command}
`;
    if (!production) {
      const local = web ? `    build: .
    ports:
      - "8000:8000"
    environment:
      SERVER_HOST: "0.0.0.0"
      SERVER_PORT: "8000"
` : `    depends_on:
      - app
    restart: on-failure
`;
      return service + local + "    env_file:\n      - .env\n" + (web ? healthcheck : "");
    }
    return service + `    environment:
      APP_ENV: production
      APP_DEBUG: "false"
      APP_URL: ${appUrl}
      CACHE_STORE: database
      QUEUE_CONNECTION: database
      SERVER_HOST: "0.0.0.0"
      SERVER_PORT: "8000"
    networks:
      - app
    secrets:
      - app_key
      - database_url
${web ? healthcheck : ""}    stop_grace_period: 30s
    deploy:
      replicas: ${replicas}
      update_config:
        order: ${order}
        failure_action: rollback
        monitor: 45s
      rollback_config:
        order: stop-first
      restart_policy:
        condition: on-failure
`;
  }).join("\n");
}

/** Monta os arquivos com a versão lida da raiz confirmada. */
function buildFiles(image, version, checkHosts, proxy, runtime) {
  const taggedImage = `${image}:${version}`;
  const usesCloudflare = proxy === "cloudflare-tunnel";
  const cloudflareService = usesCloudflare
    ? `\n  cloudflared:\n    image: cloudflare/cloudflared:2026.8.3\n    command: ["tunnel", "--no-autoupdate", "run", "--token-file", "/run/secrets/cloudflare_tunnel_token"]\n    networks:\n      - app\n    secrets:\n      - cloudflare_tunnel_token\n    deploy:\n      replicas: 2\n      update_config:\n        order: start-first\n        failure_action: rollback\n      rollback_config:\n        order: stop-first\n      restart_policy:\n        condition: on-failure\n`
    : "";
  const cloudflareSecret = usesCloudflare
    ? `  cloudflare_tunnel_token:\n    external: true\n`
    : "";
  const cloudflareVaultField = usesCloudflare ? "vault_cloudflare_tunnel_token\n" : "";
  const cloudflareSecretName = usesCloudflare ? "  - cloudflare_tunnel_token\n" : "";
  const files = {
    "Dockerfile": `FROM composer:2 AS vendor\nWORKDIR /app\nCOPY composer.json composer.lock ./\nRUN composer install --no-dev --prefer-dist --no-interaction --no-scripts\n\nFROM php:8.4-cli-bookworm AS runtime\nRUN pecl install openswoole \\\n    && docker-php-ext-enable openswoole\nWORKDIR /app\nRUN groupadd --gid 1000 app \\\n    && useradd --uid 1000 --gid app --create-home --shell /usr/sbin/nologin app\nCOPY --chown=app:app . .\nCOPY --from=vendor --chown=app:app /app/vendor ./vendor\nRUN chmod 0755 docker/entrypoint.sh\nUSER app\nEXPOSE 8000\nENTRYPOINT ["docker/entrypoint.sh"]\nCMD ["php", "artisan", "octane:start", "--server=swoole", "--host=0.0.0.0", "--port=8000"]\n`,
    ".dockerignore": `.git\n.github\nansible\n.env\nnode_modules\nstorage/logs/*\ntests\n`,
    "docker/entrypoint.sh": `#!/bin/sh\nset -eu\n\nfor secret_file in /run/secrets/*; do\n  [ -f "$secret_file" ] || continue\n  secret_name=$(basename "$secret_file" | tr '[:lower:]' '[:upper:]')\n  secret_value=$(cat "$secret_file")\n  export "$secret_name=$secret_value"\ndone\n\nexec "$@"\n`,
    "compose.yaml": `services:\n  app:\n    build: .\n    image: ${taggedImage}\n    command: ["php", "artisan", "octane:start", "--server=swoole", "--host=0.0.0.0", "--port=8000"]\n    ports:\n      - "8000:8000"\n    env_file:\n      - .env\n    healthcheck:\n      test: ["CMD", "php", "artisan", "octane:status"]\n      interval: 30s\n      timeout: 5s\n      retries: 3\n`,
    "stack.yaml": `services:\n  app:\n    image: ${taggedImage}\n    command: ["php", "artisan", "octane:start", "--server=swoole", "--host=0.0.0.0", "--port=8000"]\n    networks:\n      - app\n    secrets:\n      - app_key\n      - db_password\n    deploy:\n      replicas: 2\n      update_config:\n        order: start-first\n        failure_action: rollback\n      rollback_config:\n        order: stop-first\n      restart_policy:\n        condition: on-failure\n${cloudflareService}\nnetworks:\n  app:\n    driver: overlay\n\nsecrets:\n  app_key:\n    external: true\n  db_password:\n    external: true\n${cloudflareSecret}`,
    "ansible/requirements.yml": `collections:\n  - name: community.docker\n    version: ">=4.0.0,<5.0.0"\n  - name: ansible.posix\n    version: ">=2.0.0,<3.0.0"\n`,
    "ansible/vault-fields.txt": `vault_app_key\nvault_db_password\n${cloudflareVaultField}`,
    "ansible/check-hosts.mjs": checkHosts,
    "ansible/secrets.yml": `---\n- name: Confirmar valor protegido para cada Docker Secret\n  ansible.builtin.assert:\n    that:\n      - "lookup('ansible.builtin.vars', 'vault_' + item, default='') | length > 0"\n    fail_msg: "Cadastre vault_{{ item }} com ansible/create-vault.sh"\n  loop: "{{ app_secret_names }}"\n  no_log: true\n\n- name: Criar Docker Secrets externos\n  community.docker.docker_secret:\n    name: "{{ item }}"\n    data: "{{ lookup('ansible.builtin.vars', 'vault_' + item) }}"\n    state: present\n  loop: "{{ app_secret_names }}"\n  no_log: true\n`,
    "ansible/keys.yml": `---\n- name: Localizar chaves públicas SSH no controlador\n  ansible.builtin.set_fact:\n    local_ssh_public_key_files: "{{ query('ansible.builtin.fileglob', local_ssh_public_key_pattern) }}"\n\n- name: Confirmar que existe uma chave pública local\n  ansible.builtin.assert:\n    that:\n      - local_ssh_public_key_files | length > 0\n    fail_msg: "Nenhuma chave pública encontrada em {{ local_ssh_public_key_pattern }}"\n\n- name: Autorizar chaves públicas locais para o usuário deploy\n  ansible.posix.authorized_key:\n    user: "{{ deploy_user }}"\n    key: "{{ lookup('ansible.builtin.file', item) }}"\n    state: present\n    exclusive: false\n    manage_dir: true\n  loop: "{{ local_ssh_public_key_files }}"\n  no_log: true\n`,
    "ansible/sync-keys.yml": `---\n- name: Sincronizar chaves públicas locais\n  hosts: all\n  become: true\n  tasks:\n    - name: Manter grupo de serviço deploy\n      ansible.builtin.group:\n        name: "{{ deploy_user }}"\n        state: present\n\n    - name: Manter usuário deploy apto a receber acesso SSH por chave\n      ansible.builtin.user:\n        name: "{{ deploy_user }}"\n        group: "{{ deploy_user }}"\n        groups: docker\n        append: true\n        create_home: true\n        shell: /bin/bash\n        password_lock: true\n\n    - name: Sincronizar chaves públicas sem remover acessos existentes\n      ansible.builtin.import_tasks: keys.yml\n`,
    "ansible/inventory.example.yml": `all:\n  children:\n    swarm_managers:\n      hosts:\n        app01:\n          ansible_host: 192.0.2.10\n          ansible_port: 22\n          ansible_user: root\n    swarm_workers:\n      hosts:\n        app02:\n          ansible_host: 192.0.2.11\n          ansible_port: 22\n          ansible_user: root\n`,
    "ansible/group_vars/all.yml": `deploy_user: deploy\napp_root: /opt/apps/app\napp_stack_name: app\napp_image: "${image}"\napp_version: "${version}"\nswarm_advertise_addr: "{{ ansible_default_ipv4.address }}"\nlocal_ssh_public_key_pattern: "{{ lookup('ansible.builtin.env', 'HOME') }}/.ssh/*.pub"\napp_secret_names:\n  - app_key\n  - db_password\n${cloudflareSecretName}`,
    "ansible/templates/stack.yaml.j2": `services:\n  app:\n    image: "{{ app_image_ref | default(app_image ~ ':' ~ app_version) }}"\n    command: ["php", "artisan", "octane:start", "--server=swoole", "--host=0.0.0.0", "--port=8000"]\n    networks:\n      - app\n    secrets:\n      - app_key\n      - db_password\n    healthcheck:\n      test: ["CMD", "php", "-r", "exit(@file_get_contents('http://127.0.0.1:8000/up') === false ? 1 : 0);"]\n      interval: 10s\n      timeout: 5s\n      retries: 3\n      start_period: 15s\n    deploy:\n      replicas: 2\n      update_config:\n        order: start-first\n        failure_action: rollback\n        monitor: 45s\n      rollback_config:\n        order: stop-first\n      restart_policy:\n        condition: on-failure\n${cloudflareService}\nnetworks:\n  app:\n    driver: overlay\nsecrets:\n  app_key:\n    external: true\n  db_password:\n    external: true\n${cloudflareSecret}`,
  };
  if (!runtime) return files;

  const swarm = `${cloudflareService}
networks:
  app:
    driver: overlay

secrets:
  app_key:
    external: true
  database_url:
    external: true
${cloudflareSecret}`;
  files["compose.yaml"] = compiledServices(taggedImage, runtime.binary);
  files["stack.yaml"] = compiledServices(taggedImage, runtime.binary, '"${APP_URL:?Informe APP_URL para a stack}"') + swarm;
  files["ansible/templates/stack.yaml.j2"] = compiledServices(
    "{{ app_image_ref | default(app_image ~ ':' ~ app_version) }}",
    runtime.binary,
    '"{{ app_url | mandatory }}"',
  ) + swarm;
  files["ansible/group_vars/all.yml"] = files["ansible/group_vars/all.yml"]
    .replace("app_secret_names:", "# Defina app_url no inventário do ambiente.\napp_secret_names:")
    .replace("  - db_password\n", "  - database_url\n");
  files["ansible/vault-fields.txt"] = files["ansible/vault-fields.txt"]
    .replace("vault_db_password\n", "vault_database_url\n");
  files[".dockerignore"] += ".env.*\npublic/hot\ntarget\n";
  return files;
}

/** Carrega um asset instalado junto ao scaffold. */
function readAsset(name) {
  return readFile(new URL("../assets/" + name, import.meta.url), "utf8");
}

/** Insere a compilação e os comandos de migration sem alterar os assets do PHP. */
async function addCompiledBuild(files, runtime) {
  const [dockerfile, migration] = await Promise.all([
    readAsset("Dockerfile.compiled"),
    readAsset("migrate-compiled.yml"),
  ]);
  files.Dockerfile = dockerfile.replace(/@(\w+)@/g, (_, key) => runtime[key]);

  const manual = files["ansible/deploy.yml"];
  const migrationTask = migration.trimEnd().replace("@binary@", runtime.binary);
  files["ansible/deploy.yml"] = manual.replace(
    "    - name: Publicar stack Docker Swarm",
    migrationTask.replace(/^/gm, "    ") + "\n\n$&",
  );
  if (!files[".github/workflows/deploy.yml"]) return;

  const verifyBuild = `      - name: Verificar o build da imagem
        if: github.event_name == 'pull_request'
        run: docker build .
`;
  files[".github/workflows/deploy.yml"] = files[".github/workflows/deploy.yml"].replace(
    /      - uses: shivammathur\/setup-php@[\s\S]*?(?=      - name: Resolver versão e commit)/,
    verifyBuild,
  );
  const pipelineMigration = migrationTask + "\n  when: pipeline_migration_tasks is not defined";
  files["ansible/stack-deploy.yml"] = files["ansible/stack-deploy.yml"].replace(
    "        - name: Aplicar e conferir migrations compatíveis antes do rollout",
    pipelineMigration.replace(/^/gm, "        ") + "\n\n$&",
  );
}

/** Executa o gerador. */
async function main() {
  const { image, project, proxy, stack, pipeline, force } = parseArguments(process.argv.slice(2));
  const version = (await readFile(resolve(project, "SEMVER"), "utf8")).trim();
  if (!STABLE_SEMVER.test(version)) throw new Error(`SEMVER inválido: ${version}`);
  const runtime = await selectRuntime(project, stack);
  const checkHosts = await readAsset("check-hosts.mjs");
  const files = buildFiles(image, version, checkHosts, proxy, runtime);
  files["ansible/deploy.yml"] = await readAsset("deploy.yml");
  // Os utilitários são copiados integralmente para permitir revisão e ShellCheck.
  const assets = {
    deploy: "deploy.sh",
    "ansible/create-vault.sh": "create-vault.sh",
    "ansible/vault.mjs": "vault.mjs",
  };
  if (pipeline) {
    Object.assign(assets, {
      ".github/workflows/deploy.yml": "pipeline.yml",
      "ansible/stack-deploy.yml": "stack-deploy.yml",
      "ansible/stack-verify.yml": "stack-verify.yml",
    });
  }
  for (const [destination, source] of Object.entries(assets)) {
    files[destination] = await readAsset(source);
  }
  if (runtime) await addCompiledBuild(files, runtime);
  await writeScaffold(project, files, force);
  process.stdout.write(`${Object.keys(files).length} arquivos gerados para ${image}:${version}.\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
