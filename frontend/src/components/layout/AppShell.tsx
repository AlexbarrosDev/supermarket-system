import MenuIcon from '@mui/icons-material/Menu';
import StorefrontIcon from '@mui/icons-material/Storefront';
import { AppBar, Box, IconButton, Toolbar, Typography, useTheme } from '@mui/material';
import { Sidebar } from './Sidebar';
import { Outlet } from 'react-router-dom';
import { useState } from 'react';

export function AppShell() {
  const theme = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: 'fixed',
          left: 16,
          top: -60,
          zIndex: (currentTheme) => currentTheme.zIndex.modal + 1,
          bgcolor: 'background.paper',
          color: 'text.primary',
          p: 1.5,
          borderRadius: 1,
          boxShadow: 4,
          '&:focus': { top: 12 },
        }}
      >
        Ir para o conteúdo
      </Box>
      <AppBar position="fixed" sx={{ display: { md: 'none' }, zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="Abrir menu de navegação"
            onClick={() => setMobileOpen(true)}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          <StorefrontIcon sx={{ mr: 1 }} />
          <Typography variant="h6" noWrap sx={{ fontWeight: 700 }}>Supermarket</Typography>
        </Toolbar>
      </AppBar>
      <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <Box
        component="main"
        id="main-content"
        sx={{
          flexGrow: 1,
          width: { xs: '100%', md: 'calc(100% - 250px)' },
          p: { xs: 2, sm: 3, md: 4 },
          bgcolor: theme.palette.background.default,
          minHeight: '100vh',
          animation: 'fadeIn 0.3s ease-in',
          '@keyframes fadeIn': {
            '0%': { opacity: 0, transform: 'translateY(8px)' },
            '100%': { opacity: 1, transform: 'translateY(0)' },
          },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        <Toolbar sx={{ display: { md: 'none' } }} />
        <Outlet />
      </Box>
    </Box>
  );
}
