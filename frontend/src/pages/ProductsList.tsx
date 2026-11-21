import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box, Button, IconButton, InputAdornment, Link, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import { useDeferredValue, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { isRequestCanceled } from '../api/client';
import { productApi } from '../api/products.api';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { useNotification } from '../contexts/useNotification';
import type { ProductSummaryDTO } from '../models';

export function ProductsList() {
  const [products, setProducts] = useState<ProductSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<ProductSummaryDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const navigate = useNavigate();
  const { notify } = useNotification();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    productApi.findAll(controller.signal)
      .then(setProducts)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) setLoadError(error instanceof Error ? error.message : 'Falha ao carregar produtos.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);
  const displayedProducts = products
    .filter((product) => product.name.toLowerCase().includes(deferredSearch.trim().toLowerCase()) || String(product.id).includes(deferredSearch.trim()))
    .toSorted((first, second) => first.name.localeCompare(second.name));

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await productApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      notify('Produto excluído.', 'success');
      refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir o produto.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} onRetry={refresh} />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Produtos</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/products/new')}>Novo Produto</Button>
      </Box>
      <TextField label="Pesquisar por ID ou nome" value={search} onChange={(event) => setSearch(event.target.value)} fullWidth size="small"
        sx={{ maxWidth: 420, mb: 2 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
        <Table>
          <TableHead><TableRow sx={{ bgcolor: 'primary.main' }}>
            <TableCell sx={{ color: 'primary.contrastText', fontWeight: 600 }}>ID</TableCell>
            <TableCell sx={{ color: 'primary.contrastText', fontWeight: 600 }}>Nome</TableCell>
            <TableCell align="right" sx={{ color: 'primary.contrastText', fontWeight: 600 }}>Ações</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {displayedProducts.map((product) => (
              <TableRow key={product.id} hover>
                <TableCell><Link component={RouterLink} to={`/products/${product.id}`} underline="hover">{product.id}</Link></TableCell>
                <TableCell><Link component={RouterLink} to={`/products/${product.id}`} underline="hover" sx={{ fontWeight: 600 }}>{product.name}</Link></TableCell>
                <TableCell align="right"><Tooltip title="Excluir"><IconButton aria-label={`Excluir ${product.name}`} onClick={() => setDeleteTarget(product)} color="error" size="small"><DeleteIcon /></IconButton></Tooltip></TableCell>
              </TableRow>
            ))}
            {displayedProducts.length === 0 && <TableRow><TableCell colSpan={3} align="center" sx={{ py: 5, color: 'text.secondary' }}>Nenhum produto encontrado</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
      <ConfirmDialog open={!!deleteTarget} title="Excluir Produto" message={`Tem certeza que deseja excluir o produto "${deleteTarget?.name}"?`}
        confirmLabel="Excluir" confirmColor="error" loading={deleting} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </Box>
  );
}
