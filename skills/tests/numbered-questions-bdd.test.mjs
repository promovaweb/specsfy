/** Preserva as verificações dos quatro cenários de perguntas numeradas em Node. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from '../../tests/helpers.mjs';
import {assertInteractionModes} from '../../tests/skill-contracts.mjs';
const feature=read('skills/tests/features/perguntas_numeradas.feature');
const contract=read('skills/Spec.md');
const includes=(text,terms)=>{for(const term of terms)assert.ok(text.includes(term),term);};
function scenario(name,check){test('BDD: '+name,()=>{includes(feature,['Scenario: '+name]);check();});}
scenario('Exibir uma rodada completa de perguntas',()=>{
 includes(contract,['exatamente uma pergunta numerada por rodada','Pergunta 1','pelo menos três opções numeradas','`Escrever outra resposta`','`Gere outras opções`','`Avançar`','desde a primeira rodada']);
});
scenario('Limitar uma área de conversa',()=>{
 includes(contract,['apresente uma síntese','pare o ciclo']);
 includes(contract.split(/\s+/).join(' '),['pedir explicitamente','quantas perguntas quer responder']);
});
scenario('Confirmar o destino da área depois de avançar',()=>{
 includes(contract,['encerrar definitivamente','responder depois','voltar a responder agora','Área encerrada pelo usuário','Área adiada pelo usuário']);
 includes(contract.split(/\s+/).join(' '),['não volte ao assunto','reabrir explicitamente']);
});
scenario('Classificar todas as skills pelo modo de interação',()=>{
 assertInteractionModes();
 for(const mode of ['setup','rules','data-discovery'])includes(read(`skills/specsfy-setup/references/${mode}.md`),['Modo de interação: `perguntas`.','Contrato de perguntas numeradas']);
 for(const mode of ['stack','database'])includes(read(`skills/specsfy-setup/references/${mode}.md`),['Modo de interação: `sem perguntas`.']);
});
