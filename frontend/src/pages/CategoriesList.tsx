import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, Tooltip, Typography,
} from '@mui/material';
import { useDeferredValue, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { categoryApi } from '../api/categories.api';
import { ApiError, isRequestCanceled } from '../api/client';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { useNotification } from '../contexts/useNotification';
import type { CategoryCreateDTO, CategoryDetailsDTO } from '../models';

const schema = z.object({ name: z.string().trim().min(1, 'Nome é obrigatório.').max(255, 'Use no máximo 255 caracteres.') });

export function CategoriesList() {
  const [categories, setCategories] = useState<CategoryDetailsDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryDetailsDTO | null>(null);
  const [dialogError, setDialogError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CategoryDetailsDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const { notify } = useNotification();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<CategoryCreateDTO>({ resolver: zodResolver(schema) });

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    categoryApi.findAll(controller.signal)
      .then(setCategories)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) setLoadError(error instanceof Error ? error.message : 'Falha ao carregar categorias.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  const refresh = () => setReloadKey((key) => key + 1);
  const displayedCategories = categories
    .filter((category) => category.name.toLowerCase().includes(deferredSearch.trim().toLowerCase()) || String(category.id).includes(deferredSearch.trim()))
    .toSorted((first, second) => first.name.localeCompare(second.name));

  const openCreate = () => {
    setEditing(null);
    setDialogError('');
    reset({ name: '' });
    setDialogOpen(true);
  };

  const openEdit = (category: CategoryDetailsDTO) => {
    setEditing(category);
    setDialogError('');
    reset({ name: category.name });
    setDialogOpen(true);
  };

  const onSubmit = async (data: CategoryCreateDTO) => {
    setDialogError('');
    const payload = { name: data.name.trim().toUpperCase() };
    try {
      if (editing) await categoryApi.update(editing.id, payload);
      else await categoryApi.create(payload);
      setDialogOpen(false);
      notify(editing ? 'Categoria atualizada.' : 'Categoria criada.', 'success');
      refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields.name) setError('name', { message: error.fields.name });
      else setDialogError(error instanceof Error ? error.message : 'Não foi possível salvar a categoria.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await categoryApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      notify('Categoria excluída.', 'success');
      refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir a categoria.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} onRetry={refresh} />;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>Categorias</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>Nova Categoria</Button>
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
            {displayedCategories.map((category) => (
              <TableRow key={category.id} hover>
                <TableCell>{category.id}</TableCell>
                <TableCell sx={{ fontWeight: 500 }}>{category.name}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Editar"><IconButton aria-label={`Editar ${category.name}`} onClick={() => openEdit(category)} color="primary"><EditIcon /></IconButton></Tooltip>
                  <Tooltip title="Excluir"><IconButton aria-label={`Excluir ${category.name}`} onClick={() => setDeleteTarget(category)} color="error"><DeleteIcon /></IconButton></Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {displayedCategories.length === 0 && <TableRow><TableCell colSpan={3} align="center" sx={{ py: 5, color: 'text.secondary' }}>Nenhuma categoria encontrada</TableCell></TableRow>}
          </TableBody>
        </Table>
      </TableContainer>
      <Dialog open={dialogOpen} onClose={isSubmitting ? undefined : () => setDialogOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle sx={{ fontWeight: 600 }}>{editing ? 'Editar Categoria' : 'Nova Categoria'}</DialogTitle>
          <DialogContent>
            <TextField autoComplete="off" autoFocus label="Nome" fullWidth margin="dense" {...register('name')}
              error={!!errors.name} helperText={errors.name?.message} slotProps={{ htmlInput: { maxLength: 255, style: { textTransform: 'uppercase' } } }} />
            {dialogError && <Alert severity="error" sx={{ mt: 2 }}>{dialogError}</Alert>}
          </DialogContent>
          <DialogActions><Button onClick={() => setDialogOpen(false)} disabled={isSubmitting}>Cancelar</Button><Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : 'Salvar'}</Button></DialogActions>
        </Box>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Excluir Categoria" message={`Tem certeza que deseja excluir a categoria "${deleteTarget?.name}"?`}
        confirmLabel="Excluir" confirmColor="error" loading={deleting} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </Box>
  );
}
