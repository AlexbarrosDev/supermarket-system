import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import InventoryIcon from '@mui/icons-material/Inventory';
import PeopleIcon from '@mui/icons-material/People';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import { Alert, Box, Button, Card, CardActionArea, CardContent, Grid, Typography, alpha, useTheme } from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clientApi } from '../api/clients.api';
import { isRequestCanceled } from '../api/client';
import { productApi } from '../api/products.api';
import { saleApi } from '../api/sales.api';
import { ErrorState } from '../components/ui/ErrorState';
import { Loading } from '../components/ui/Loading';
import { formatCurrency } from '../utils/format';

interface DashboardStats {
  sales: number | null;
  products: number | null;
  clients: number | null;
  total: number | null;
}

const INITIAL_STATS: DashboardStats = { sales: null, products: null, clients: null, total: null };

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const navigate = useNavigate();
  const theme = useTheme();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrors([]);

    Promise.allSettled([
      saleApi.findAll(controller.signal),
      productApi.findAll(controller.signal),
      clientApi.findAll(controller.signal),
    ]).then(([salesResult, productsResult, clientsResult]) => {
      if (controller.signal.aborted) return;

      const nextStats = { ...INITIAL_STATS };
      const nextErrors: string[] = [];

      if (salesResult.status === 'fulfilled') {
        const finalized = salesResult.value.filter((sale) => sale.status === 'FINALIZED');
        nextStats.sales = finalized.length;
        nextStats.total = finalized.reduce((cents, sale) => cents + Math.round(sale.total * 100), 0) / 100;
      } else if (!isRequestCanceled(salesResult.reason)) {
        nextErrors.push(`Vendas: ${salesResult.reason instanceof Error ? salesResult.reason.message : 'falha ao carregar'}`);
      }

      if (productsResult.status === 'fulfilled') nextStats.products = productsResult.value.length;
      else if (!isRequestCanceled(productsResult.reason)) {
        nextErrors.push(`Produtos: ${productsResult.reason instanceof Error ? productsResult.reason.message : 'falha ao carregar'}`);
      }

      if (clientsResult.status === 'fulfilled') nextStats.clients = clientsResult.value.length;
      else if (!isRequestCanceled(clientsResult.reason)) {
        nextErrors.push(`Clientes: ${clientsResult.reason instanceof Error ? clientsResult.reason.message : 'falha ao carregar'}`);
      }

      setStats(nextStats);
      setErrors(nextErrors);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });

    return () => controller.abort();
  }, [reloadKey]);

  if (loading) return <Loading />;
  if (errors.length === 3) {
    return <ErrorState message={errors.join(' | ')} onRetry={() => setReloadKey((key) => key + 1)} />;
  }

  const cards = [
    {
      label: 'Vendas finalizadas', value: stats.sales ?? 'Indisponível', icon: <PointOfSaleIcon sx={{ fontSize: 40 }} />,
      color: theme.palette.primary.main, path: '/sales',
    },
    {
      label: 'Produtos cadastrados', value: stats.products ?? 'Indisponível', icon: <InventoryIcon sx={{ fontSize: 40 }} />,
      color: theme.palette.success.main, path: '/products',
    },
    {
      label: 'Clientes cadastrados', value: stats.clients ?? 'Indisponível', icon: <PeopleIcon sx={{ fontSize: 40 }} />,
      color: theme.palette.warning.main, path: '/clients',
    },
    {
      label: 'Faturamento finalizado', value: stats.total === null ? 'Indisponível' : formatCurrency(stats.total),
      icon: <AttachMoneyIcon sx={{ fontSize: 40 }} />, color: theme.palette.secondary.main, path: '/sales',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>Dashboard</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>Resumo do sistema</Typography>
      {errors.length > 0 && (
        <Alert severity="warning" action={<Button color="inherit" size="small" onClick={() => setReloadKey((key) => key + 1)}>Tentar novamente</Button>} sx={{ mb: 3 }}>
          Alguns indicadores não puderam ser carregados: {errors.join(' | ')}
        </Alert>
      )}
      <Grid container spacing={3}>
        {cards.map((card) => (
          <Grid key={card.label} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card sx={{ borderRadius: 3, boxShadow: 3, height: '100%' }}>
              <CardActionArea onClick={() => navigate(card.path)} sx={{ height: '100%' }}>
                <CardContent sx={{ bgcolor: alpha(card.color, 0.12), minHeight: 120 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ color: card.color }}>{card.icon}</Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>{card.label}</Typography>
                      <Typography
                        variant={typeof card.value === 'number' ? 'h4' : 'h6'}
                        sx={{ fontWeight: 700, color: card.color, overflowWrap: 'anywhere' }}
                      >
                        {card.value}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
