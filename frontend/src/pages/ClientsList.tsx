import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box, Button, InputAdornment, Link, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { useDeferredValue, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { isRequestCanceled } from '../api/client';
import { clientApi } from '../api/clients.api';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import type { ClientSummaryDTO } from '../models';

export function ClientsList() {
  const [clients, setClients] = useState<ClientSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    clientApi.findAll(controller.signal)
      .then(setClients)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) setLoadError(error instanceof Error ? error.message : 'Falha ao carregar clientes.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  const displayedClients = clients
    .filter((client) => client.name.toLowerCase().includes(deferredSearch.trim().toLowerCase()) || String(client.id).includes(deferredSearch.trim()))
    .toSorted((first, second) => first.name.localeCompare(second.name));

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => setReloadKey((key) => key + 1)} />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Clientes</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/clients/new')}>Novo Cliente</Button>
      </Box>
      <TextField label="Pesquisar por ID ou nome" value={search} onChange={(event) => setSearch(event.target.value)} fullWidth size="small"
        sx={{ maxWidth: 420, mb: 2 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
        <Table>
          <TableHead><TableRow sx={{ bgcolor: 'primary.main' }}>
            <TableCell sx={{ color: 'primary.contrastText', fontWeight: 600 }}>ID</TableCell>
            <TableCell sx={{ color: 'primary.contrastText', fontWeight: 600 }}>Nome</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {displayedClients.map((client) => (
              <TableRow key={client.id} hover>
                <TableCell><Link component={RouterLink} to={`/clients/${client.id}`} underline="hover">{client.id}</Link></TableCell>
                <TableCell><Link component={RouterLink} to={`/clients/${client.id}`} underline="hover" sx={{ fontWeight: 600 }}>{client.name}</Link></TableCell>
              </TableRow>
            ))}
            {displayedClients.length === 0 && <TableRow><TableCell colSpan={2} align="center" sx={{ py: 5, color: 'text.secondary' }}>Nenhum cliente encontrado</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
