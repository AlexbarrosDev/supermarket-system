import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  Box, Button, Divider, Grid, Link, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { ApiError, isRequestCanceled } from '../api/client';
import { saleApi } from '../api/sales.api';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { StatusChip } from '../components/ui/StatusChip';
import { useNotification } from '../contexts/useNotification';
import type { SaleDetailsDTO } from '../models';
import { formatCurrency, formatDate } from '../utils/format';
import { parsePositiveId } from '../utils/validation';

export function SaleDetails() {
  const { id } = useParams();
  const saleId = parsePositiveId(id);
  const navigate = useNavigate();
  const [sale, setSale] = useState<SaleDetailsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { notify } = useNotification();

  useEffect(() => {
    if (!saleId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    saleApi.findById(saleId, controller.signal)
      .then(setSale)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) {
          setNotFound(error instanceof ApiError && error.status === 404);
          setLoadError(error instanceof Error ? error.message : 'Falha ao carregar a venda.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [saleId, reloadKey]);

  const handleCancel = async () => {
    if (!sale || canceling) return;
    setCanceling(true);
    try {
      await saleApi.updateStatus(sale.id, { status: 'CANCELED' });
      setCancelDialogOpen(false);
      notify('Venda cancelada.', 'success');
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível cancelar a venda.');
    } finally {
      setCanceling(false);
    }
  };

  const handleDelete = async () => {
    if (!sale || deleting) return;
    setDeleting(true);
    try {
      await saleApi.remove(sale.id);
      notify('Venda excluída.', 'success');
      navigate('/sales');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir a venda.');
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (!saleId) return <ErrorState title="Venda inválida" message="O identificador informado não é válido." />;
  if (loading) return <Loading />;
  if (loadError) return <ErrorState title={notFound ? 'Venda não encontrada' : undefined} message={loadError} onRetry={notFound ? undefined : () => setReloadKey((key) => key + 1)} />;
  if (!sale) return <ErrorState title="Venda não encontrada" message="A venda solicitada não está disponível." />;

  return (
    <Box sx={{ maxWidth: 960 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Button variant="outlined" size="small" onClick={() => navigate('/sales')} startIcon={<ArrowBackIcon />}>Voltar</Button>
          <Box><Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Venda #{sale.id}</Typography><Typography variant="body2" color="text.secondary">{formatDate(sale.saleDate)}</Typography></Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {sale.status === 'FINALIZED' && <Button variant="outlined" color="error" startIcon={<CancelIcon />} onClick={() => setCancelDialogOpen(true)}>Cancelar Venda</Button>}
          {sale.status === 'CANCELED' && <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setDeleteDialogOpen(true)}>Excluir Venda</Button>}
        </Box>
      </Box>
      <Paper sx={{ p: { xs: 2, sm: 3 }, mb: 3, borderRadius: 2, boxShadow: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Dados da Venda</Typography><Divider sx={{ mb: 2 }} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Cliente</Typography><Link component={RouterLink} to={`/clients/${sale.client.id}`} underline="hover" variant="h6" sx={{ fontWeight: 600 }}>{sale.client.name}</Link></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Status</Typography><StatusChip status={sale.status} /></Grid>
        </Grid>
      </Paper>
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Itens da Venda</Typography>
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
        <Table sx={{ minWidth: 620 }}><TableHead><TableRow sx={{ bgcolor: 'primary.main' }}>
          {['Produto', 'Qtd', 'Preço Unit.', 'Subtotal'].map((heading, index) => <TableCell key={heading} align={index === 0 ? 'left' : 'right'} sx={{ color: 'primary.contrastText', fontWeight: 600 }}>{heading}</TableCell>)}
        </TableRow></TableHead><TableBody>
          {sale.items.map((item, index) => <TableRow key={`${item.product.id}-${index}`} hover>
            <TableCell sx={{ fontWeight: 500 }}>{item.product.name}</TableCell><TableCell align="right">{item.quantity}</TableCell><TableCell align="right">{formatCurrency(item.unitPrice)}</TableCell><TableCell align="right" sx={{ fontWeight: 600 }}>{formatCurrency(item.subTotal)}</TableCell>
          </TableRow>)}
          {sale.items.length === 0 && <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>Nenhum item encontrado</TableCell></TableRow>}
        </TableBody></Table>
      </TableContainer>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}><Paper sx={{ p: 2, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText' }}><Typography variant="h5" sx={{ fontWeight: 700 }}>Total: {formatCurrency(sale.total)}</Typography></Paper></Box>
      <ConfirmDialog open={cancelDialogOpen} title="Cancelar Venda" message="Tem certeza que deseja cancelar esta venda? Esta ação não pode ser desfeita."
        confirmLabel="Sim, cancelar" confirmColor="error" loading={canceling} onConfirm={handleCancel} onCancel={() => setCancelDialogOpen(false)} />
      <ConfirmDialog open={deleteDialogOpen} title="Excluir Venda" message="Tem certeza que deseja excluir esta venda? Esta ação é permanente."
        confirmLabel="Excluir" confirmColor="error" loading={deleting} onConfirm={handleDelete} onCancel={() => setDeleteDialogOpen(false)} />
    </Box>
  );
}
