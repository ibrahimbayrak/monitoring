// One line at the top of the Excel wizard in the mockup.
import { Alert } from '@mui/material';
import { say } from './texts.ts';

export default function WizardHint() {
  return (
    <Alert severity="info" sx={{ mb: 1, py: 0 }}>
      {say('hint')}
    </Alert>
  );
}
