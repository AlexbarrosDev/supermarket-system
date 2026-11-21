import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box, Button, InputAdornment, Link, MenuItem, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import { useDeferredValue, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { isRequestCanceled } from '../api/client';
import { saleApi } from '../api/sales.api';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { StatusChip } from '../components/ui/StatusChip';
import type { SaleStatus, SaleSummaryDTO } from '../models';
import { formatCurrency, formatDateShort } from '../utils/format';

type StatusFilter = SaleStatus | 'ALL';

export function SalesList() {
  const [sales, setSales] = useState<SaleSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const deferredSearch = useDeferredValue(search);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    saleApi.findAll(controller.signal)
      .then(setSales)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) setLoadError(error instanceof Error ? error.message : 'Falha ao carregar vendas.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  const query = deferredSearch.trim().toLowerCase();
  const displayedSales = sales
    .filter((sale) => statusFilter === 'ALL' || sale.status === statusFilter)
    .filter((sale) => !query || String(sale.id).includes(query) || sale.client.name.toLowerCase().includes(query))
    .toSorted((first, second) => new Date(second.saleDate).getTime() - new Date(first.saleDate).getTime());

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => setReloadKey((key) => key + 1)} />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Vendas</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/sales/new')}>Nova Venda</Button>
      </Box>
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <TextField label="Pesquisar por ID ou cliente" value={search} onChange={(event) => setSearch(event.target.value)} size="small" fullWidth sx={{ maxWidth: 420 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
        <TextField select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)} size="small" sx={{ minWidth: 170 }}>
          <MenuItem value="ALL">Todos</MenuItem><MenuItem value="FINALIZED">Finalizadas</MenuItem><MenuItem value="CANCELED">Canceladas</MenuItem>
        </TextField>
      </Box>
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
        <Table sx={{ minWidth: 680 }}>
          <TableHead><TableRow sx={{ bgcolor: 'primary.main' }}>
            {['ID', 'Data', 'Cliente', 'Total', 'Status'].map((heading) => <TableCell key={heading} sx={{ color: 'primary.contrastText', fontWeight: 600 }}>{heading}</TableCell>)}
          </TableRow></TableHead>
          <TableBody>
            {displayedSales.map((sale) => (
              <TableRow key={sale.id} hover>
                <TableCell><Link component={RouterLink} to={`/sales/${sale.id}`} underline="hover">{sale.id}</Link></TableCell>
                <TableCell>{formatDateShort(sale.saleDate)}</TableCell>
                <TableCell><Link component={RouterLink} to={`/sales/${sale.id}`} underline="hover" sx={{ fontWeight: 600 }}>{sale.client.name}</Link></TableCell>
                <TableCell>{formatCurrency(sale.total)}</TableCell>
                <TableCell><StatusChip status={sale.status} /></TableCell>
              </TableRow>
            ))}
            {displayedSales.length === 0 && <TableRow><TableCell colSpan={5} align="center" sx={{ py: 5, color: 'text.secondary' }}>Nenhuma venda encontrada</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
