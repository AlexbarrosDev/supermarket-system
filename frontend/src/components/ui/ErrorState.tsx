import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Alert, Box, Button, Typography } from '@mui/material';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Não foi possível carregar os dados', message, onRetry }: ErrorStateProps) {
  return (
    <Box role="alert" sx={{ py: 6, maxWidth: 560, mx: 'auto', textAlign: 'center' }}>
      <SearchOffIcon color="error" sx={{ fontSize: 56 }} />
      <Typography variant="h5" component="h1" sx={{ mt: 2, fontWeight: 700 }}>{title}</Typography>
      <Alert severity="error" sx={{ mt: 2, textAlign: 'left' }}>{message}</Alert>
      {onRetry && <Button variant="contained" onClick={onRetry} sx={{ mt: 3 }}>Tentar novamente</Button>}
    </Box>
  );
}
