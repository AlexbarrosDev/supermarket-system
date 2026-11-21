import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  Alert, Box, Dialog, DialogContent, DialogTitle, IconButton, InputAdornment, MenuItem,
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
} from '@mui/material';
import { useDeferredValue, useEffect, useState } from 'react';
import { isRequestCanceled } from '../../api/client';
import { clientApi } from '../../api/clients.api';
import type { ClientSummaryDTO } from '../../models';
import { Loading } from './Loading';

interface ClientSearchDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (client: ClientSummaryDTO) => void;
}

type FilterField = 'id' | 'name';

export function ClientSearchDialog({ open, onClose, onSelect }: ClientSearchDialogProps) {
  const [clients, setClients] = useState<ClientSummaryDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [filterField, setFilterField] = useState<FilterField>('name');
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setSearch('');
    clientApi.findAll(controller.signal)
      .then((data) => setClients(data.toSorted((first, second) => first.name.localeCompare(second.name))))
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) setLoadError(error instanceof Error ? error.message : 'Falha ao carregar clientes.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, reloadKey]);

  const filtered = clients.filter((client) => {
    const query = deferredSearch.trim().toLowerCase();
    if (!query) return true;
    return filterField === 'id' ? String(client.id).includes(query) : client.name.toLowerCase().includes(query);
  });

  const selectClient = (client: ClientSummaryDTO) => {
    onSelect(client);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        Selecionar Cliente
        <IconButton aria-label="Fechar busca de clientes" onClick={onClose}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', gap: 1, mb: 2, mt: 1, flexDirection: { xs: 'column', sm: 'row' } }}>
          <TextField select label="Campo" value={filterField} onChange={(event) => setFilterField(event.target.value as FilterField)} size="small" sx={{ minWidth: 120 }}>
            <MenuItem value="id">ID</MenuItem><MenuItem value="name">Nome</MenuItem>
          </TextField>
          <TextField autoComplete="off" label="Pesquisar" value={search} onChange={(event) => setSearch(event.target.value)} size="small" fullWidth
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
        </Box>
        {loading ? <Loading /> : loadError ? (
          <Alert severity="error" action={<IconButton aria-label="Tentar novamente" onClick={() => setReloadKey((key) => key + 1)}><SearchIcon /></IconButton>}>{loadError}</Alert>
        ) : (
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small"><TableHead><TableRow sx={{ bgcolor: 'primary.main' }}>
              <TableCell width={80} sx={{ color: 'primary.contrastText', fontWeight: 600 }}>ID</TableCell><TableCell sx={{ color: 'primary.contrastText', fontWeight: 600 }}>Nome</TableCell>
            </TableRow></TableHead><TableBody>
              {filtered.map((client) => <TableRow key={client.id} hover tabIndex={0} role="button" aria-label={`Selecionar ${client.name}`} sx={{ cursor: 'pointer' }}
                onClick={() => selectClient(client)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectClient(client); } }}>
                <TableCell>{client.id}</TableCell><TableCell sx={{ fontWeight: 500 }}>{client.name}</TableCell>
              </TableRow>)}
              {filtered.length === 0 && <TableRow><TableCell colSpan={2} align="center" sx={{ py: 4, color: 'text.secondary' }}>Nenhum cliente encontrado</TableCell></TableRow>}
            </TableBody></Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
}
