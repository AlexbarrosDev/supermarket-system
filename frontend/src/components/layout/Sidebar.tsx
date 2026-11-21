import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Box, Typography,
  Menu, MenuItem, ListItem, Divider, Tooltip,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import CategoryIcon from '@mui/icons-material/Category';
import GroupIcon from '@mui/icons-material/Group';
import InventoryIcon from '@mui/icons-material/Inventory';
import PeopleIcon from '@mui/icons-material/People';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import PaletteIcon from '@mui/icons-material/Palette';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import LogoutIcon from '@mui/icons-material/Logout';
import { useThemeContext } from '../../contexts/useThemeContext';
import { useAuth } from '../../contexts/useAuth';

const DRAWER_WIDTH = 250;

const menuItems = [
  { label: 'Dashboard', path: '/', icon: <HomeIcon /> },
  { label: 'Grupos', path: '/groups', icon: <GroupIcon /> },
  { label: 'Categorias', path: '/categories', icon: <CategoryIcon /> },
  { label: 'Produtos', path: '/products', icon: <InventoryIcon /> },
  { label: 'Clientes', path: '/clients', icon: <PeopleIcon /> },
  { label: 'Vendas', path: '/sales', icon: <PointOfSaleIcon /> },
];

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { themeName, themeOptions, setTheme } = useThemeContext();
  const { userLogin, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const goTo = (path: string) => {
    navigate(path);
    onMobileClose();
  };

  const handleLogout = () => {
    logout();
    onMobileClose();
    navigate('/login', { replace: true });
  };

  const drawerContent = (
    <>
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <StorefrontIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h6" sx={{ fontWeight: 700, whiteSpace: 'nowrap', letterSpacing: 1 }}>
            Supermarket
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List component="nav" aria-label="Navegação principal" sx={{ flex: 1, pt: 1 }}>
        {menuItems.map((item) => {
          const selected = location.pathname === item.path ||
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <ListItemButton
              key={item.path}
              selected={selected}
              onClick={() => goTo(item.path)}
              sx={{
                mx: 1,
                borderRadius: 2,
                my: 0.5,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  '&:hover': { bgcolor: 'primary.dark' },
                  '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
      <Divider />
      <List>
        <ListItem>
          <ListItemIcon sx={{ minWidth: 40 }}><AccountCircleIcon /></ListItemIcon>
          <Tooltip title={userLogin ?? ''} placement="right">
            <ListItemText
              primary={userLogin || 'Usuário'}
              secondary="Sessão ativa"
              slotProps={{ primary: { noWrap: true } }}
            />
          </Tooltip>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ mx: 1, borderRadius: 2, my: 0.5 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <PaletteIcon />
            </ListItemIcon>
            <ListItemText
              primary={themeName}
              secondary="Tema"
            />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding>
          <ListItemButton onClick={handleLogout} sx={{ mx: 1, borderRadius: 2, my: 0.5 }}>
            <ListItemIcon sx={{ minWidth: 40 }}><LogoutIcon /></ListItemIcon>
            <ListItemText primary="Sair" />
          </ListItemButton>
        </ListItem>
      </List>

      <Menu
        anchorEl={anchorEl}
        open={!!anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {themeOptions.map((opt) => (
          <MenuItem
            key={opt.name}
            selected={themeName === opt.name}
            onClick={() => { setTheme(opt.name); setAnchorEl(null); }}
            sx={{ fontWeight: themeName === opt.name ? 600 : 400 }}
          >
            {opt.name}
          </MenuItem>
        ))}
      </Menu>
    </>
  );

  return (
    <Box component="aside" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        {drawerContent}
      </Drawer>
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
          },
        }}
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
}
