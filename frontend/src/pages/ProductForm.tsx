import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Divider, Grid, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { categoryApi } from '../api/categories.api';
import { ApiError, isRequestCanceled } from '../api/client';
import { groupApi } from '../api/groups.api';
import { productApi } from '../api/products.api';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { useNotification } from '../contexts/useNotification';
import type { CategoryDetailsDTO, GroupDetailsDTO, ProductCreateDTO, ProductUpdateDTO } from '../models';
import { parsePositiveId } from '../utils/validation';

const schema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório.').max(255, 'Use no máximo 255 caracteres.'),
  currentPrice: z.coerce.number().positive('Preço deve ser positivo.').max(Number.MAX_SAFE_INTEGER / 100, 'Preço acima do limite suportado.')
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, 'Use no máximo duas casas decimais.'),
  categoryId: z.coerce.number().int().positive('Selecione uma categoria.'),
  groupId: z.coerce.number().int().positive('Selecione um grupo.'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
});

type ProductFormInput = z.input<typeof schema>;
type ProductFormValues = z.output<typeof schema>;

export function ProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = id !== undefined;
  const productId = isEditing ? parsePositiveId(id) : null;
  const invalidRoute = isEditing && productId === null;
  const [groups, setGroups] = useState<GroupDetailsDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDetailsDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const { notify } = useNotification();
  const { register, handleSubmit, control, reset, setError, formState: { errors, isSubmitting } } = useForm<ProductFormInput, undefined, ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', currentPrice: 0, categoryId: 0, groupId: 0, status: 'ACTIVE' },
  });

  useEffect(() => {
    if (invalidRoute) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setNotFound(false);

    const load = async () => {
      try {
        if (productId) {
          const [loadedGroups, loadedCategories, product] = await Promise.all([
            groupApi.findAll(controller.signal), categoryApi.findAll(controller.signal), productApi.findById(productId, controller.signal),
          ]);
          setGroups(loadedGroups);
          setCategories(loadedCategories);
          reset({
            name: product.name,
            currentPrice: product.currentPrice,
            categoryId: product.category.id,
            groupId: product.group.id,
            status: product.status,
          });
        } else {
          const [loadedGroups, loadedCategories] = await Promise.all([
            groupApi.findAll(controller.signal), categoryApi.findAll(controller.signal),
          ]);
          setGroups(loadedGroups);
          setCategories(loadedCategories);
        }
      } catch (error) {
        if (!isRequestCanceled(error)) {
          setNotFound(error instanceof ApiError && error.status === 404 && !!productId);
          setLoadError(error instanceof Error ? error.message : 'Falha ao carregar o formulário.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();
    return () => controller.abort();
  }, [invalidRoute, productId, reloadKey, reset]);

  const onSubmit = async (data: ProductFormValues) => {
    setSubmitError('');
    const payload: ProductCreateDTO = { ...data, name: data.name.trim().toUpperCase() };
    try {
      if (productId) await productApi.update(productId, payload as ProductUpdateDTO);
      else await productApi.create(payload);
      notify(productId ? 'Produto atualizado.' : 'Produto criado.', 'success');
      navigate('/products');
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        for (const [field, message] of Object.entries(error.fields)) {
          if (field === 'name' || field === 'currentPrice' || field === 'categoryId' || field === 'groupId' || field === 'status') {
            setError(field, { message });
          }
        }
      } else setSubmitError(error instanceof Error ? error.message : 'Não foi possível salvar o produto.');
    }
  };

  if (invalidRoute) return <ErrorState title="Produto inválido" message="O identificador informado não é válido." />;
  if (loading) return <Loading />;
  if (loadError) return <ErrorState title={notFound ? 'Produto não encontrado' : undefined} message={loadError} onRetry={notFound ? undefined : () => setReloadKey((key) => key + 1)} />;

  const missingDependencies = groups.length === 0 || categories.length === 0;

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>{productId ? 'Editar Produto' : 'Novo Produto'}</Typography>
      {missingDependencies && <Alert severity="warning" sx={{ mb: 2 }}>Cadastre ao menos um grupo e uma categoria antes de salvar um produto.</Alert>}
      <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, boxShadow: 3 }}>
        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Informações do Produto</Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            <Grid size={12}><TextField autoComplete="off" label="Nome" fullWidth {...register('name')} error={!!errors.name}
              helperText={errors.name?.message} slotProps={{ htmlInput: { maxLength: 255, style: { textTransform: 'uppercase' } } }} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><TextField autoComplete="off" label="Preço" type="number" fullWidth slotProps={{ htmlInput: { step: '0.01', min: '0.01' } }}
              {...register('currentPrice')} error={!!errors.currentPrice} helperText={errors.currentPrice?.message} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><Controller name="status" control={control} render={({ field }) => (
              <TextField {...field} select label="Status" fullWidth error={!!errors.status} helperText={errors.status?.message}>
                <MenuItem value="ACTIVE">Ativo</MenuItem><MenuItem value="INACTIVE">Inativo</MenuItem>
              </TextField>
            )} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><Controller name="categoryId" control={control} render={({ field }) => (
              <TextField {...field} select label="Categoria" fullWidth error={!!errors.categoryId} helperText={errors.categoryId?.message}>
                <MenuItem value={0} disabled>Selecione</MenuItem>{categories.map((category) => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
              </TextField>
            )} /></Grid>
            <Grid size={{ xs: 12, sm: 6 }}><Controller name="groupId" control={control} render={({ field }) => (
              <TextField {...field} select label="Grupo" fullWidth error={!!errors.groupId} helperText={errors.groupId?.message}>
                <MenuItem value={0} disabled>Selecione</MenuItem>{groups.map((group) => <MenuItem key={group.id} value={group.id}>{group.name}</MenuItem>)}
              </TextField>
            )} /></Grid>
            {submitError && <Grid size={12}><Alert severity="error">{submitError}</Alert></Grid>}
            <Grid size={12}><Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', flexWrap: 'wrap', mt: 2 }}>
              <Button onClick={() => navigate('/products')} disabled={isSubmitting}>Cancelar</Button>
              <Button type="submit" variant="contained" disabled={isSubmitting || missingDependencies}>{isSubmitting ? 'Salvando...' : productId ? 'Atualizar' : 'Salvar'}</Button>
            </Box></Grid>
          </Grid>
        </Box>
      </Paper>
    </Box>
  );
}
