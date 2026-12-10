import { InfoIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { TeamInvitationContext } from '@/types';

type Props = {
    invitation: TeamInvitationContext;
    action: 'Log in' | 'Register' | 'Entre' | 'Crie sua conta';
};

export default function TeamInvitationAlert({ invitation, action }: Props) {
    const label =
        action === 'Log in'
            ? 'Entre'
            : action === 'Register'
              ? 'Crie sua conta'
              : action;

    return (
        <Alert data-test="team-invitation-alert" variant="info">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>
                {label} para participar da clínica &ldquo;{invitation.teamName}
                &rdquo;.
            </AlertDescription>
        </Alert>
    );
}
