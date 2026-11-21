import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert, Box, Button, Chip, Grid, IconButton, InputAdornment, MenuItem, Paper, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Tooltip, Typography,
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError, isRequestCanceled } from '../api/client';
import { clientApi } from '../api/clients.api';
import { productApi } from '../api/products.api';
import { saleApi } from '../api/sales.api';
import { ClientSearchDialog } from '../components/ui/ClientSearchDialog';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { StatusChip } from '../components/ui/StatusChip';
import { useNotification } from '../contexts/useNotification';
import type { ClientDetailsDTO, ClientSummaryDTO, ProductDetailsDTO, ProductSummaryDTO, SaleCreateDTO } from '../models';
import { formatCurrency } from '../utils/format';
import { parsePositiveId } from '../utils/validation';

const schema = z.object({
  clientId: z.number().int().positive('Selecione um cliente.').max(Number.MAX_SAFE_INTEGER, 'ID de cliente inválido.'),
  items: z.array(z.object({
    productId: z.number().int().positive('Selecione um produto.'),
    quantity: z.number().int('Use uma quantidade inteira.').positive('Mínimo 1.').max(2_147_483_647, 'Quantidade acima do limite.'),
  })).min(1, 'Adicione pelo menos um item.'),
}).superRefine((data, context) => {
  const seen = new Set<number>();
  data.items.forEach((item, index) => {
    if (item.productId > 0 && seen.has(item.productId)) {
      context.addIssue({ code: 'custom', path: ['items', index, 'productId'], message: 'Este produto já foi adicionado.' });
    }
    seen.add(item.productId);
  });
});

type SaleFormValues = z.infer<typeof schema>;

export function SaleForm() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ProductSummaryDTO[]>([]);
  const [productDetails, setProductDetails] = useState<Record<number, ProductDetailsDTO>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [clientInput, setClientInput] = useState('');
  const [selectedClient, setSelectedClient] = useState<ClientDetailsDTO | null>(null);
  const [clientError, setClientError] = useState('');
  const [clientLoading, setClientLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const clientRequest = useRef<AbortController | null>(null);
  const { notify } = useNotification();
  const { control, handleSubmit, setValue, setError, formState: { errors, isSubmitting } } = useForm<SaleFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { clientId: 0, items: [{ productId: 0, quantity: 1 }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchedItems = useWatch({ control, name: 'items' });

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    productApi.findAll(controller.signal)
      .then((data) => setProducts(data.toSorted((first, second) => first.name.localeCompare(second.name))))
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) setLoadError(error instanceof Error ? error.message : 'Falha ao carregar produtos.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => () => clientRequest.current?.abort(), []);

  const selectClientById = async (id: number) => {
    clientRequest.current?.abort();
    const controller = new AbortController();
    clientRequest.current = controller;
    setClientLoading(true);
    setClientError('');
    try {
      const client = await clientApi.findById(id, controller.signal);
      if (clientRequest.current !== controller) return;
      setSelectedClient(client);
      setClientInput(`${client.name} (ID: ${client.id})`);
      setValue('clientId', client.id, { shouldValidate: true });
    } catch (error) {
      if (!isRequestCanceled(error)) {
        setSelectedClient(null);
        setValue('clientId', 0, { shouldValidate: true });
        setClientError(error instanceof Error ? error.message : 'Cliente não encontrado.');
      }
    } finally {
      if (clientRequest.current === controller) setClientLoading(false);
    }
  };

  const lookupClient = () => {
    if (selectedClient) return;
    const id = parsePositiveId(clientInput.trim());
    if (!id) {
      setClientError(clientInput.trim() ? 'Informe apenas um ID numérico válido ou use a busca.' : 'Selecione um cliente.');
      setValue('clientId', 0, { shouldValidate: true });
      return;
    }
    void selectClientById(id);
  };

  const handleClientInput = (value: string) => {
    clientRequest.current?.abort();
    setClientInput(value.toUpperCase());
    setSelectedClient(null);
    setClientError('');
    setValue('clientId', 0, { shouldValidate: value.length > 0 });
  };

  const handleClientSelect = (client: ClientSummaryDTO) => {
    setClientInput(String(client.id));
    void selectClientById(client.id);
  };

  const loadProductDetail = (productId: number) => {
    if (!productId || productDetails[productId]) return;
    productApi.findById(productId)
      .then((details) => setProductDetails((current) => ({ ...current, [productId]: details })))
      .catch((error: unknown) => notify(error instanceof Error ? error.message : 'Não foi possível consultar o produto.'));
  };

  const estimatedCents = watchedItems.reduce((total, item) => {
    const details = productDetails[item.productId];
    return details && Number.isInteger(item.quantity) && item.quantity > 0
      ? total + Math.round(details.currentPrice * 100) * item.quantity
      : total;
  }, 0);

  const onSubmit = async (data: SaleFormValues) => {
    setSubmitError('');
    try {
      const created = await saleApi.create(data as SaleCreateDTO);
      notify('Venda registrada.', 'success');
      navigate(`/sales/${created.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.fields.clientId) setError('clientId', { message: error.fields.clientId });
      else setSubmitError(error instanceof Error ? error.message : 'Não foi possível registrar a venda.');
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => setReloadKey((key) => key + 1)} />;

  return (
    <Box sx={{ maxWidth: 960 }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>Nova Venda</Typography>
      {products.length === 0 && <Alert severity="warning" sx={{ mb: 2 }}>Não existem produtos cadastrados para realizar uma venda.</Alert>}
      <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, boxShadow: 3 }}>
        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, md: 8 }}><TextField label="Cliente" value={clientInput} onChange={(event) => handleClientInput(event.target.value)}
              onBlur={lookupClient} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); lookupClient(); } }}
              placeholder="Digite o ID ou use a busca" fullWidth disabled={clientLoading}
              slotProps={{ input: { endAdornment: <InputAdornment position="end"><Tooltip title="Buscar cliente"><IconButton type="button" aria-label="Buscar cliente" onMouseDown={(event) => event.preventDefault()} onClick={() => setDialogOpen(true)}><SearchIcon /></IconButton></Tooltip></InputAdornment> } }}
              error={!!errors.clientId || !!clientError} helperText={clientError || errors.clientId?.message || (clientLoading ? 'Consultando cliente...' : ' ')} /></Grid>
            {selectedClient && <Grid size={{ xs: 12, md: 4 }}><Box sx={{ height: '100%', display: 'flex', alignItems: 'center', gap: 1.5 }}><StatusChip status={selectedClient.status} /><Typography sx={{ fontWeight: 600 }}>{selectedClient.name}</Typography></Box></Grid>}
          </Grid>
          {selectedClient && selectedClient.status !== 'ACTIVE' && <Alert severity="warning" sx={{ mb: 3 }}>O cliente selecionado está {selectedClient.status === 'BLOCKED' ? 'bloqueado' : 'inativo'}. O servidor permite concluir a venda nesse estado.</Alert>}
          <ClientSearchDialog open={dialogOpen} onClose={() => setDialogOpen(false)} onSelect={handleClientSelect} />
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Itens da Venda</Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ mb: 2, borderRadius: 1 }}>
            <Table size="small" sx={{ minWidth: 680 }}>
              <TableHead><TableRow sx={{ bgcolor: 'action.hover' }}><TableCell sx={{ fontWeight: 600 }}>Produto</TableCell><TableCell width={150} sx={{ fontWeight: 600 }}>Quantidade</TableCell><TableCell align="right" sx={{ fontWeight: 600 }}>Subtotal estimado</TableCell><TableCell width={64} align="center" sx={{ fontWeight: 600 }}>Remover</TableCell></TableRow></TableHead>
              <TableBody>{fields.map((fieldItem, index) => {
                const selectedProduct = productDetails[watchedItems[index]?.productId];
                const quantity = watchedItems[index]?.quantity || 0;
                return <TableRow key={fieldItem.id}>
                  <TableCell><Controller name={`items.${index}.productId`} control={control} render={({ field }) => (
                    <TextField {...field} value={field.value || 0} select label="Produto" fullWidth size="small"
                      onChange={(event) => { const productId = Number(event.target.value); field.onChange(productId); loadProductDetail(productId); }}
                      error={!!errors.items?.[index]?.productId} helperText={errors.items?.[index]?.productId?.message || (selectedProduct?.status === 'INACTIVE' ? 'Produto inativo; o servidor permite a venda.' : ' ')}>
                      <MenuItem value={0} disabled>Selecione</MenuItem>{products.map((product) => <MenuItem key={product.id} value={product.id}>{product.name}</MenuItem>)}
                    </TextField>
                  )} /></TableCell>
                  <TableCell><Controller name={`items.${index}.quantity`} control={control} render={({ field }) => (
                    <TextField {...field} type="number" label="Qtd." fullWidth size="small" onChange={(event) => field.onChange(Number(event.target.value))}
                      slotProps={{ htmlInput: { min: 1, max: 2_147_483_647, step: 1 } }} error={!!errors.items?.[index]?.quantity} helperText={errors.items?.[index]?.quantity?.message || ' '} />
                  )} /></TableCell>
                  <TableCell align="right"><Typography sx={{ fontWeight: 600 }}>{selectedProduct && quantity > 0 ? formatCurrency(selectedProduct.currentPrice * quantity) : '-'}</Typography></TableCell>
                  <TableCell align="center"><Tooltip title="Remover item"><span><IconButton type="button" aria-label={`Remover item ${index + 1}`} onClick={() => remove(index)} color="error" disabled={fields.length === 1}><DeleteIcon /></IconButton></span></Tooltip></TableCell>
                </TableRow>;
              })}</TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, alignItems: 'center', flexWrap: 'wrap', mb: 3 }}>
            <Button type="button" variant="outlined" startIcon={<AddIcon />} onClick={() => append({ productId: 0, quantity: 1 })}>Adicionar Item</Button>
            <Chip color="primary" variant="outlined" label={`Total estimado: ${formatCurrency(estimatedCents / 100)}`} sx={{ fontWeight: 700 }} />
          </Box>
          {errors.items?.root?.message && <Alert severity="error" sx={{ mb: 2 }}>{errors.items.root.message}</Alert>}
          {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button onClick={() => navigate('/sales')} disabled={isSubmitting}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={isSubmitting || products.length === 0}>{isSubmitting ? 'Finalizando...' : 'Finalizar Venda'}</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}
