// Next to "Excel yükle" in the mockup: feeds an invented .xlsx to the real
// reader and setup wizard, so the process can be seen without a file.
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import { Button } from '@mui/material';
import type { ChangeEvent } from 'react';
import { say } from './texts.ts';

export default function SampleExcelButton({ onFile }: { onFile: (e: ChangeEvent<HTMLInputElement>) => void }) {
  const run = async () => {
    const { sampleWorkbook } = await import('./sample-data.ts');
    onFile({ target: { files: [await sampleWorkbook()], value: '' } } as unknown as ChangeEvent<HTMLInputElement>);
  };
  return (
    <Button variant="contained" disableElevation startIcon={<AutoAwesomeRounded />} onClick={run} data-testid="sample-excel" sx={{ height: 40, px: 2 }}>
      {say('sampleExcel')}
    </Button>
  );
}
