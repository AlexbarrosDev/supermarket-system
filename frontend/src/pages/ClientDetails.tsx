import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid,
  MenuItem, Paper, TextField, Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, isRequestCanceled } from '../api/client';
import { clientApi } from '../api/clients.api';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { StatusChip } from '../components/ui/StatusChip';
import { useNotification } from '../contexts/useNotification';
import type { ClientDetailsDTO, ClientStatus } from '../models';
import { formatDate } from '../utils/format';
import { formatCep, formatCpf, formatPhone, parsePositiveId } from '../utils/validation';

const STATUS_LABELS: Record<ClientStatus, string> = { ACTIVE: 'Ativo', INACTIVE: 'Inativo', BLOCKED: 'Bloqueado' };

export function ClientDetails() {
  const { id } = useParams();
  const clientId = parsePositiveId(id);
  const navigate = useNavigate();
  const [client, setClient] = useState<ClientDetailsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<ClientStatus>('INACTIVE');
  const [changingStatus, setChangingStatus] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { notify } = useNotification();

  useEffect(() => {
    if (!clientId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    clientApi.findById(clientId, controller.signal)
      .then(setClient)
      .catch((error: unknown) => {
        if (!isRequestCanceled(error)) {
          setNotFound(error instanceof ApiError && error.status === 404);
          setLoadError(error instanceof Error ? error.message : 'Falha ao carregar o cliente.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [clientId, reloadKey]);

  const openStatusDialog = () => {
    if (!client) return;
    setTargetStatus(client.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
    setStatusDialogOpen(true);
  };

  const handleStatusChange = async () => {
    if (!client || changingStatus || targetStatus === client.status) return;
    setChangingStatus(true);
    try {
      await clientApi.updateStatus(client.id, { status: targetStatus });
      setStatusDialogOpen(false);
      notify('Status do cliente atualizado.', 'success');
      setReloadKey((key) => key + 1);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível alterar o status.');
    } finally {
      setChangingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!client || deleting) return;
    setDeleting(true);
    try {
      await clientApi.remove(client.id);
      notify('Cliente excluído.', 'success');
      navigate('/clients');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Não foi possível excluir o cliente.');
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (!clientId) return <ErrorState title="Cliente inválido" message="O identificador informado não é válido." />;
  if (loading) return <Loading />;
  if (loadError) return <ErrorState title={notFound ? 'Cliente não encontrado' : undefined} message={loadError} onRetry={notFound ? undefined : () => setReloadKey((key) => key + 1)} />;
  if (!client) return <ErrorState title="Cliente não encontrado" message="O cliente solicitado não está disponível." />;

  return (
    <Box sx={{ maxWidth: 820 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 3 }}>
        <Button variant="outlined" size="small" onClick={() => navigate('/clients')} startIcon={<ArrowBackIcon />}>Voltar</Button>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{client.name}</Typography>
        <StatusChip status={client.status} />
      </Box>
      <Paper sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, boxShadow: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'primary.main' }}>Informações do Cliente</Typography><Divider sx={{ mb: 2 }} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">ID</Typography><Typography sx={{ fontWeight: 500 }}>{client.id}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">CPF</Typography><Typography sx={{ fontWeight: 500 }}>{formatCpf(client.cpf)}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Telefone</Typography><Typography sx={{ fontWeight: 500 }}>{client.phone ? formatPhone(client.phone) : '-'}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Typography variant="body2" color="text.secondary">Cadastro</Typography><Typography sx={{ fontWeight: 500 }}>{formatDate(client.registrationDate)}</Typography></Grid>
        </Grid>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 3, mb: 2, color: 'primary.main' }}>Endereço</Typography><Divider sx={{ mb: 2 }} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 8 }}><Typography variant="body2" color="text.secondary">Rua</Typography><Typography>{client.address?.street || '-'}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="body2" color="text.secondary">Número</Typography><Typography>{client.address?.number || '-'}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="body2" color="text.secondary">Cidade</Typography><Typography>{client.address?.city || '-'}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="body2" color="text.secondary">Estado</Typography><Typography>{client.address?.state || '-'}</Typography></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><Typography variant="body2" color="text.secondary">CEP</Typography><Typography>{client.address?.zip ? formatCep(client.address.zip) : '-'}</Typography></Grid>
        </Grid>
        <Box sx={{ display: 'flex', gap: 2, mt: 4, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={() => setDeleteDialogOpen(true)}>Excluir</Button>
          <Button variant="outlined" onClick={openStatusDialog}>Alterar status</Button>
          <Button variant="contained" startIcon={<EditIcon />} onClick={() => navigate(`/clients/${client.id}/edit`)}>Editar</Button>
        </Box>
      </Paper>
      <Dialog open={statusDialogOpen} onClose={changingStatus ? undefined : () => setStatusDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Alterar status</DialogTitle>
        <DialogContent><TextField select label="Novo status" value={targetStatus} onChange={(event) => setTargetStatus(event.target.value as ClientStatus)} fullWidth sx={{ mt: 1 }}>
          {(Object.keys(STATUS_LABELS) as ClientStatus[]).filter((status) => status !== client.status).map((status) => <MenuItem key={status} value={status}>{STATUS_LABELS[status]}</MenuItem>)}
        </TextField></DialogContent>
        <DialogActions><Button onClick={() => setStatusDialogOpen(false)} disabled={changingStatus}>Cancelar</Button><Button variant="contained" onClick={handleStatusChange} disabled={changingStatus}>{changingStatus ? 'Alterando...' : 'Confirmar'}</Button></DialogActions>
      </Dialog>
      <ConfirmDialog open={deleteDialogOpen} title="Excluir Cliente" message={`Tem certeza que deseja excluir o cliente "${client.name}"?`}
        confirmLabel="Excluir" confirmColor="error" loading={deleting} onConfirm={handleDelete} onCancel={() => setDeleteDialogOpen(false)} />
    </Box>
  );
}
