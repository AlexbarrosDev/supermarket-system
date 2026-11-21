import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Box, Button, Chip, Divider, Grid, Paper, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, isRequestCanceled } from '../api/client';
import { productApi } from '../api/products.api';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { StatusChip } from '../components/ui/StatusChip';
import { useNotification } from '../contexts/useNotification';
import type { ProductDetailsDTO } from '../models';
import { formatCurrency, formatDate } from '../utils/format';
import { parsePositiveId } from '../utils/validation';

export function ProductDetails() {
  const { id } = useParams();
  const productId = parsePositiveId(id);
  const navigate = useNavigate();
  const [product, setProduct] = useState<ProductDetailsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { notify } = useNotification();

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    productApi.findById(productId, controller.signal)
      .then(setProduct)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) {
          setNotFound(error instanceof ApiError && error.status === 404);
          setLoadError(error instanceof Error ? error.message : 'Falha ao carregar o produto.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [productId, reloadKey]);

  const handleToggleStatus = async () => {
    if (!product || toggling) return;
    setToggling(true);
    try {
      await productApi.updateStatus(product.id, { status: product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' });
      setStatusDialogOpen(false);
      notify('Status do produto atualizado.', 'success');
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível alterar o status.');
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    if (!product || deleting) return;
    setDeleting(true);
    try {
      await productApi.remove(product.id);
      notify('Produto excluído.', 'success');
      navigate('/products');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir o produto.');
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (!productId) return <ErrorState title="Produto inválido" message="O identificador informado não é válido." />;
  if (loading) return <Loading />;
  if (loadError) return <ErrorState title={notFound ? 'Produto não encontrado' : undefined} message={loadError} onRetry={notFound ? undefined : () => setReloadKey((key) => key + 1)} />;
  if (!product) return <ErrorState title="Produto não encontrado" message="O produto solicitado não está disponível." />;

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Button variant="outlined" size="small" onClick={() => navigate('/products')} startIcon={<ArrowBackIcon />}>Voltar</Button>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{product.name}</Typography>
        <StatusChip status={product.status} />
      </Box>
      <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, boxShadow: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Informações do Produto</Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">ID</Typography><Typography sx={{ fontWeight: 500 }}>{product.id}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Preço</Typography><Typography sx={{ fontWeight: 700, color: 'success.main', fontSize: '1.1rem' }}>{formatCurrency(product.currentPrice)}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Categoria</Typography><Chip label={product.category.name} variant="outlined" color="primary" size="small" /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Grupo</Typography><Chip label={product.group.name} variant="outlined" color="secondary" size="small" /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Criado em</Typography><Typography>{formatDate(product.createdAt)}</Typography></Grid>
        </Grid>
        <Box sx={{ display: 'flex', gap: 2, mt: 4, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setDeleteDialogOpen(true)} disabled={deleting}>Excluir</Button>
          <Button variant="outlined" color={product.status === 'ACTIVE' ? 'warning' : 'success'} onClick={() => setStatusDialogOpen(true)} disabled={toggling}>{product.status === 'ACTIVE' ? 'Inativar' : 'Ativar'}</Button>
          <Button variant="contained" startIcon={<EditIcon />} onClick={() => navigate(`/products/${product.id}/edit`)}>Editar</Button>
        </Box>
      </Paper>
      <ConfirmDialog open={statusDialogOpen} title="Alterar Status" message={`Tem certeza que deseja ${product.status === 'ACTIVE' ? 'inativar' : 'ativar'} o produto "${product.name}"?`}
        onConfirm={handleToggleStatus} onCancel={() => setStatusDialogOpen(false)} loading={toggling} />
      <ConfirmDialog open={deleteDialogOpen} title="Excluir Produto" message={`Tem certeza que deseja excluir o produto "${product.name}"?`}
        confirmLabel="Excluir" confirmColor="error" onConfirm={handleDelete} onCancel={() => setDeleteDialogOpen(false)} loading={deleting} />
    </Box>
  );
}
