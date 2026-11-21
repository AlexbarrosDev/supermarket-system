import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Box, Button, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

export function NotFound() {
  const navigate = useNavigate();
  return (
    <Box sx={{ minHeight: '60vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <Box>
        <SearchOffIcon color="primary" sx={{ fontSize: 72 }} />
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mt: 2 }}>
          Página não encontrada
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>
          O endereço informado não existe no sistema.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')}>Ir para o dashboard</Button>
      </Box>
    </Box>
  );
}
