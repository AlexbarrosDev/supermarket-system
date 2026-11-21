import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert, Box, Button, CircularProgress, Divider, Grid, InputAdornment, MenuItem,
  Paper, TextField, Typography,
} from '@mui/material';
import axios from 'axios';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { ApiError, isRequestCanceled } from '../api/client';
import { clientApi } from '../api/clients.api';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { useNotification } from '../contexts/useNotification';
import type { ClientCreateDTO, ClientStatus, ClientUpdateDTO } from '../models';
import { formatCep, formatCpf, formatPhone, isValidCpf, onlyDigits, parsePositiveId } from '../utils/validation';

const schema = z.object({
  name: z.string().trim().min(1, 'Nome é obrigatório.').max(255, 'Use no máximo 255 caracteres.'),
  cpf: z.string().refine(isValidCpf, 'Informe um CPF válido.'),
  status: z.enum(['ACTIVE', 'INACTIVE', 'BLOCKED']),
  phone: z.string().max(255, 'Telefone muito longo.'),
  address: z.object({
    street: z.string().trim().min(1, 'Rua é obrigatória.').max(100, 'Use no máximo 100 caracteres.'),
    number: z.string().trim().min(1, 'Número é obrigatório.').max(100, 'Use no máximo 100 caracteres.'),
    city: z.string().trim().min(1, 'Cidade é obrigatória.').max(100, 'Use no máximo 100 caracteres.'),
    state: z.string().trim().regex(/^[A-Za-z]{2}$/, 'Informe uma UF com duas letras.'),
    zip: z.string().refine((value) => onlyDigits(value).length === 8, 'Informe um CEP com oito dígitos.'),
  }),
});

type ClientFormValues = z.infer<typeof schema>;

interface ViaCepResponse {
  logradouro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
}

export function ClientForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = id !== undefined;
  const clientId = isEditing ? parsePositiveId(id) : null;
  const invalidRoute = isEditing && clientId === null;
  const [loadingCep, setLoadingCep] = useState(false);
  const [cepError, setCepError] = useState('');
  const [loading, setLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const cepRequest = useRef<AbortController | null>(null);
  const { notify } = useNotification();
  const { register, handleSubmit, control, setValue, reset, setError, formState: { errors, isSubmitting } } = useForm<ClientFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '', cpf: '', status: 'ACTIVE', phone: '',
      address: { street: '', number: '', city: '', state: '', zip: '' },
    },
  });

  useEffect(() => {
    if (!clientId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setNotFound(false);
    clientApi.findById(clientId, controller.signal)
      .then((client) => reset({
        name: client.name,
        cpf: formatCpf(client.cpf),
        status: client.status,
        phone: formatPhone(client.phone || ''),
        address: {
          street: client.address?.street || '', number: client.address?.number || '',
          city: client.address?.city || '', state: client.address?.state || '', zip: formatCep(client.address?.zip || ''),
        },
      }))
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) {
          setNotFound(error instanceof ApiError && error.status === 404);
          setLoadError(error instanceof Error ? error.message : 'Falha ao carregar o cliente.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [clientId, reloadKey, reset]);

  useEffect(() => () => cepRequest.current?.abort(), []);

  const fetchAddressByCep = async (cep: string) => {
    const digits = onlyDigits(cep);
    setCepError('');
    if (digits.length !== 8) return;

    cepRequest.current?.abort();
    const controller = new AbortController();
    cepRequest.current = controller;
    setLoadingCep(true);
    try {
      const { data } = await axios.get<ViaCepResponse>(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal, timeout: 8_000 });
      if (data.erro) {
        setCepError('CEP não encontrado. Preencha o endereço manualmente.');
        return;
      }
      setValue('address.street', (data.logradouro || '').toUpperCase(), { shouldValidate: true });
      setValue('address.city', (data.localidade || '').toUpperCase(), { shouldValidate: true });
      setValue('address.state', (data.uf || '').toUpperCase(), { shouldValidate: true });
    } catch (error) {
      if (!axios.isCancel(error)) setCepError('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
    } finally {
      if (cepRequest.current === controller) setLoadingCep(false);
    }
  };

  const onSubmit = async (data: ClientFormValues) => {
    setSubmitError('');
    const address = {
      street: data.address.street.trim().toUpperCase(), number: data.address.number.trim().toUpperCase(),
      city: data.address.city.trim().toUpperCase(), state: data.address.state.trim().toUpperCase(), zip: onlyDigits(data.address.zip),
    };
    try {
      if (clientId) {
        const payload: ClientUpdateDTO = { name: data.name.trim().toUpperCase(), phone: onlyDigits(data.phone), address };
        const updated = await clientApi.update(clientId, payload);
        const confirmed = updated.name === payload.name
          && (updated.phone || '') === (payload.phone || '')
          && updated.address?.street === address.street
          && updated.address?.number === address.number
          && updated.address?.city === address.city
          && updated.address?.state === address.state
          && updated.address?.zip === address.zip;
        if (!confirmed) {
          setSubmitError('O servidor respondeu à edição, mas não confirmou os novos dados. Nenhuma alteração foi considerada concluída.');
          return;
        }
        notify('Cliente atualizado.', 'success');
        navigate(`/clients/${clientId}`);
      } else {
        const payload: ClientCreateDTO = {
          name: data.name.trim().toUpperCase(), cpf: onlyDigits(data.cpf), status: data.status,
          phone: onlyDigits(data.phone) || undefined, address,
        };
        const created = await clientApi.create(payload);
        notify('Cliente criado.', 'success');
        navigate(`/clients/${created.id}`);
      }
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        for (const [field, message] of Object.entries(error.fields)) {
          if (field === 'name' || field === 'cpf' || field === 'status' || field === 'phone') setError(field, { message });
        }
      } else setSubmitError(error instanceof Error ? error.message : 'Não foi possível salvar o cliente.');
    }
  };

  if (invalidRoute) return <ErrorState title="Cliente inválido" message="O identificador informado não é válido." />;
  if (loading) return <Loading />;
  if (loadError) return <ErrorState title={notFound ? 'Cliente não encontrado' : undefined} message={loadError} onRetry={notFound ? undefined : () => setReloadKey((key) => key + 1)} />;

  return (
    <Box sx={{ maxWidth: 820 }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>{clientId ? 'Editar Cliente' : 'Novo Cliente'}</Typography>
      <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, boxShadow: 3 }}>
        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Dados do Cliente</Typography><Divider sx={{ mb: 2 }} />
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6 }}><TextField autoComplete="off" label="Nome" fullWidth {...register('name')} error={!!errors.name} helperText={errors.name?.message}
              slotProps={{ htmlInput: { maxLength: 255, style: { textTransform: 'uppercase' } } }} /></Grid>
            {!clientId && <Grid size={{ xs: 12, sm: 6, md: 3 }}><Controller name="cpf" control={control} render={({ field }) => (
              <TextField {...field} label="CPF" fullWidth onChange={(event) => field.onChange(formatCpf(event.target.value))} error={!!errors.cpf} helperText={errors.cpf?.message} />
            )} /></Grid>}
            {!clientId && <Grid size={{ xs: 12, sm: 6, md: 3 }}><Controller name="status" control={control} render={({ field }) => (
              <TextField {...field} select label="Status" fullWidth error={!!errors.status} helperText={errors.status?.message}>
                {(['ACTIVE', 'INACTIVE', 'BLOCKED'] as ClientStatus[]).map((status) => <MenuItem key={status} value={status}>{status === 'ACTIVE' ? 'Ativo' : status === 'INACTIVE' ? 'Inativo' : 'Bloqueado'}</MenuItem>)}
              </TextField>
            )} /></Grid>}
            <Grid size={{ xs: 12, sm: 6 }}><Controller name="phone" control={control} render={({ field }) => (
              <TextField {...field} label="Telefone" fullWidth onChange={(event) => field.onChange(formatPhone(event.target.value))} error={!!errors.phone} helperText={errors.phone?.message} />
            )} /></Grid>
          </Grid>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Endereço</Typography><Divider sx={{ mb: 2 }} />
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 4 }}><Controller name="address.zip" control={control} render={({ field }) => (
              <TextField {...field} label="CEP" fullWidth placeholder="00000-000" onChange={(event) => { field.onChange(formatCep(event.target.value)); setCepError(''); }}
                onBlur={(event) => { field.onBlur(); void fetchAddressByCep(event.target.value); }} error={!!errors.address?.zip || !!cepError} helperText={errors.address?.zip?.message || cepError}
                slotProps={{ input: { endAdornment: loadingCep ? <InputAdornment position="end"><CircularProgress size={20} /></InputAdornment> : undefined } }} />
            )} /></Grid>
            <Grid size={{ xs: 12, sm: 8, md: 6 }}><TextField label="Rua" fullWidth {...register('address.street')} error={!!errors.address?.street} helperText={errors.address?.street?.message}
              slotProps={{ htmlInput: { maxLength: 100, style: { textTransform: 'uppercase' } } }} /></Grid>
            <Grid size={{ xs: 12, sm: 4, md: 2 }}><TextField label="Número" fullWidth {...register('address.number')} error={!!errors.address?.number} helperText={errors.address?.number?.message}
              slotProps={{ htmlInput: { maxLength: 100 } }} /></Grid>
            <Grid size={{ xs: 12, sm: 8 }}><TextField label="Cidade" fullWidth {...register('address.city')} error={!!errors.address?.city} helperText={errors.address?.city?.message}
              slotProps={{ htmlInput: { maxLength: 100, style: { textTransform: 'uppercase' } } }} /></Grid>
            <Grid size={{ xs: 12, sm: 4 }}><TextField label="Estado" fullWidth {...register('address.state')} error={!!errors.address?.state} helperText={errors.address?.state?.message}
              slotProps={{ htmlInput: { maxLength: 2, style: { textTransform: 'uppercase' } } }} /></Grid>
          </Grid>
          {submitError && <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert>}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button onClick={() => navigate(clientId ? `/clients/${clientId}` : '/clients')} disabled={isSubmitting}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Salvando...' : clientId ? 'Atualizar' : 'Salvar'}</Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}
