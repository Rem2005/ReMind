// src/pages/HomePage.tsx
import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Container,
  Drawer,
  Grid,
  IconButton,
  Link,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import BrandMark from '../components/BrandMark';
import SupportArtworkCard from '../components/SupportArtworkCard';
import ThemeToggleButton from '../components/ThemeToggleButton';
import { useAuth } from '../hooks/useAuth';
import { useThemeMode } from '../hooks/useThemeMode';
import { MOTION } from '../theme/tokens';

const SUPPORT_CARDS = [
  {
    title: 'Connect with a counsellor',
    description:
      'Talk one-on-one with a verified counsellor about what life has been like since the event. You choose where to start.',
    cta: 'View counselling',
    icon: <GroupsOutlinedIcon fontSize="small" />,
  },
  {
    title: 'Private messaging',
    description:
      'Write to your counsellor when speaking out loud feels difficult. Come back to the conversation whenever you are ready.',
    cta: 'Explore messaging',
    icon: <ChatBubbleOutlineOutlinedIcon fontSize="small" />,
  },
  {
    title: 'Video counselling',
    description:
      'Meet with your counsellor remotely in a dedicated call room. You can keep your camera off or leave at any time.',
    cta: 'See video sessions',
    icon: <VideocamOutlinedIcon fontSize="small" />,
  },
];

const PUBLIC_RESOURCE_GUIDES = [
  {
    id: 'feelings',
    title: 'Making sense of how you feel',
    body: 'After a disaster, you might feel on edge, tired, distracted, or numb. Reactions vary from person to person and day to day. You can start with what you are noticing today without retelling the whole event.',
  },
  {
    id: 'steadiness',
    title: 'Finding a little steadiness',
    body: 'Brief grounding habits—slow breathing, drinking water, stepping away from constant news alerts, or checking in with one trusted person—can help soften moments of overwhelm.',
  },
  {
    id: 'preparing',
    title: 'Preparing for a counselling session',
    body: 'There is no right script for reaching out. Sharing even a sentence or two about sleep, worry, or daily routines gives your counsellor a gentle place to begin.',
  },
];

const HomePage: React.FC = () => {
  const { user, role } = useAuth();
  const { tokens } = useThemeMode();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryCtaTarget = user
    ? role === 'counselor'
      ? '/counselor-dashboard'
      : '/user-dashboard'
    : '/signup';

  const workspaceTarget = role === 'counselor' ? '/counselor-dashboard' : '/user-dashboard';

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: tokens.canvas,
        color: tokens.ink,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Navigation */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          bgcolor: tokens.panel,
          borderBottom: `1px solid ${tokens.line}`,
        }}
      >
        <Container
          maxWidth={false}
          sx={{
            maxWidth: 1344,
            px: { xs: 2.5, sm: 4.5, lg: 8 },
            py: 1.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <BrandMark to="/" />

          {/* Desktop Center Nav */}
          <Box
            component="nav"
            aria-label="Primary navigation"
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              gap: 3.5,
            }}
          >
            <Link
              href="#services"
              underline="none"
              sx={{
                fontSize: '0.875rem',
                fontWeight: 500,
                color: tokens.muted,
                transition: `color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}`,
                '&:hover': { color: tokens.ink },
              }}
            >
              Services
            </Link>
            <Link
              href="#resources"
              underline="none"
              sx={{
                fontSize: '0.875rem',
                fontWeight: 500,
                color: tokens.muted,
                transition: `color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}`,
                '&:hover': { color: tokens.ink },
              }}
            >
              Recovery resources
            </Link>
            <Link
              href="#privacy"
              underline="none"
              sx={{
                fontSize: '0.875rem',
                fontWeight: 500,
                color: tokens.muted,
                transition: `color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}`,
                '&:hover': { color: tokens.ink },
              }}
            >
              Privacy
            </Link>
            {user && (
              <Link
                component={RouterLink}
                to={workspaceTarget}
                underline="none"
                sx={{
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: tokens.accent,
                  '&:hover': { textDecoration: 'underline' },
                }}
              >
                {role === 'counselor' ? 'Counsellor workspace' : 'My support'}
              </Link>
            )}
          </Box>

          {/* Header Actions */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <ThemeToggleButton />
            {!user ? (
              <>
                <Button
                  component={RouterLink}
                  to="/login"
                  variant="text"
                  sx={{
                    display: { xs: 'none', sm: 'inline-flex' },
                    color: tokens.ink,
                    '&:hover': { bgcolor: tokens.wash },
                  }}
                >
                  Log in
                </Button>
                <Button
                  component={RouterLink}
                  to="/signup"
                  variant="contained"
                  endIcon={<ArrowForwardIcon fontSize="small" />}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Get Started
                </Button>
              </>
            ) : (
              <Button
                component={RouterLink}
                to={workspaceTarget}
                variant="contained"
                endIcon={<ArrowForwardIcon fontSize="small" />}
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              >
                Open Workspace
              </Button>
            )}
            <IconButton
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              sx={{
                display: { xs: 'inline-flex', md: 'none' },
                border: `1px solid ${tokens.line}`,
                bgcolor: tokens.panel,
                color: tokens.ink,
              }}
            >
              <MenuIcon fontSize="small" />
            </IconButton>
          </Box>
        </Container>
      </Box>

      {/* Mobile Navigation Drawer */}
      <Drawer
        anchor="right"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        PaperProps={{
          sx: {
            width: 280,
            bgcolor: tokens.panel,
            color: tokens.ink,
            p: 2,
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <BrandMark size="sm" to="/" />
          <IconButton aria-label="Close navigation menu" onClick={() => setMobileMenuOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>
        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <ListItem disablePadding>
            <ListItemButton
              component="a"
              href="#services"
              onClick={() => setMobileMenuOpen(false)}
              sx={{ borderRadius: '10px' }}
            >
              <ListItemText primary="Services" />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component="a"
              href="#resources"
              onClick={() => setMobileMenuOpen(false)}
              sx={{ borderRadius: '10px' }}
            >
              <ListItemText primary="Recovery resources" />
            </ListItemButton>
          </ListItem>
          <ListItem disablePadding>
            <ListItemButton
              component="a"
              href="#privacy"
              onClick={() => setMobileMenuOpen(false)}
              sx={{ borderRadius: '10px' }}
            >
              <ListItemText primary="Privacy" />
            </ListItemButton>
          </ListItem>
          {user && (
            <ListItem disablePadding>
              <ListItemButton
                component={RouterLink}
                to={workspaceTarget}
                onClick={() => setMobileMenuOpen(false)}
                sx={{ borderRadius: '10px' }}
              >
                <ListItemText
                  primary={role === 'counselor' ? 'Counsellor workspace' : 'My support'}
                />
              </ListItemButton>
            </ListItem>
          )}
        </List>
        <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {!user ? (
            <>
              <Button
                component={RouterLink}
                to="/login"
                variant="outlined"
                fullWidth
                onClick={() => setMobileMenuOpen(false)}
              >
                Log in
              </Button>
              <Button
                component={RouterLink}
                to="/signup"
                variant="contained"
                fullWidth
                endIcon={<ArrowForwardIcon fontSize="small" />}
                onClick={() => setMobileMenuOpen(false)}
              >
                Get Started
              </Button>
            </>
          ) : (
            <Button
              component={RouterLink}
              to={workspaceTarget}
              variant="contained"
              fullWidth
              onClick={() => setMobileMenuOpen(false)}
            >
              Open Workspace
            </Button>
          )}
        </Box>
      </Drawer>

      {/* Hero Section */}
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Container
          maxWidth={false}
          sx={{
            maxWidth: 1344,
            px: { xs: 2.5, sm: 4.5, lg: 8 },
            py: { xs: 5, sm: 7, lg: 9 },
          }}
        >
          <Grid container spacing={{ xs: 4, md: 6 }} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  px: 1.5,
                  py: 0.75,
                  borderRadius: '9999px',
                  bgcolor: tokens.wash,
                  color: tokens.accent,
                  border: `1px solid ${tokens.line}`,
                  mb: 3,
                }}
              >
                <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
                <Typography
                  component="span"
                  sx={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                  }}
                >
                  SUPPORT AFTER A DISASTER
                </Typography>
              </Box>

              <Typography
                variant="h1"
                sx={{
                  fontSize: { xs: '2.35rem', sm: '3.1rem', lg: '3.6rem' },
                  color: tokens.ink,
                  mb: 2.5,
                }}
              >
                A little more room{' '}
                <Box component="span" sx={{ color: tokens.accent }}>
                  to breathe.
                </Box>
              </Typography>

              <Typography
                sx={{
                  fontSize: { xs: '1rem', sm: '1.0625rem' },
                  lineHeight: 1.65,
                  color: tokens.muted,
                  maxWidth: '52ch',
                  mb: 4,
                }}
              >
                You don&apos;t have to navigate the aftermath of a disaster or traumatic event
                alone. Talk with a counsellor or explore recovery resources at your own pace.
              </Typography>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 3.5 }}>
                <Button
                  component={RouterLink}
                  to={primaryCtaTarget}
                  variant="contained"
                  size="large"
                  endIcon={<ArrowForwardIcon fontSize="small" />}
                >
                  {user ? 'Go to Workspace' : 'Get Started'}
                </Button>
                <Button component="a" href="#services" variant="outlined" size="large">
                  Explore Services
                </Button>
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, color: tokens.muted }}>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                  <VerifiedUserOutlinedIcon sx={{ fontSize: 18, color: tokens.accent }} />
                  <Typography variant="body2" sx={{ color: tokens.muted }}>
                    One-on-one support
                  </Typography>
                </Box>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                  <FavoriteBorderIcon sx={{ fontSize: 18, color: tokens.accent }} />
                  <Typography variant="body2" sx={{ color: tokens.muted }}>
                    Share only what feels right
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <SupportArtworkCard />
            </Grid>
          </Grid>
        </Container>

        {/* Ways to Find Support */}
        <Box
          id="services"
          sx={{
            bgcolor: tokens.panel,
            borderTop: `1px solid ${tokens.line}`,
            borderBottom: `1px solid ${tokens.line}`,
            py: { xs: 6, md: 8 },
          }}
        >
          <Container maxWidth={false} sx={{ maxWidth: 1344, px: { xs: 2.5, sm: 4.5, lg: 8 } }}>
            <Box sx={{ textAlign: 'center', maxWidth: 620, mx: 'auto', mb: 5 }}>
              <Typography
                variant="overline"
                sx={{
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  color: tokens.accent,
                  display: 'block',
                  mb: 1,
                }}
              >
                WAYS TO FIND SUPPORT
              </Typography>
              <Typography variant="h2" sx={{ fontSize: { xs: '1.85rem', md: '2.35rem' }, mb: 1.5 }}>
                Support that meets you where you are.
              </Typography>
              <Typography sx={{ color: tokens.muted }}>
                There&apos;s no set timeline for recovery. Choose the kind of support that feels
                right today.
              </Typography>
            </Box>

            <Grid container spacing={3}>
              {SUPPORT_CARDS.map((card) => (
                <Grid size={{ xs: 12, md: 4 }} key={card.title}>
                  <Box
                    sx={{
                      height: '100%',
                      p: 3,
                      borderRadius: '16px',
                      border: `1px solid ${tokens.line}`,
                      bgcolor: tokens.canvas,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 2.5,
                      transition: `border-color ${MOTION.uiDurationMs}ms ${MOTION.easeOut}, transform ${MOTION.uiDurationMs}ms ${MOTION.easeOut}`,
                      '@media (hover: hover) and (pointer: fine)': {
                        '&:hover': {
                          borderColor: tokens.brandBlue,
                          transform: 'translateY(-2px)',
                        },
                      },
                    }}
                  >
                    <Box>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: '12px',
                          bgcolor: tokens.wash,
                          color: tokens.accent,
                          display: 'grid',
                          placeItems: 'center',
                          mb: 2,
                        }}
                      >
                        {card.icon}
                      </Box>
                      <Typography variant="h6" sx={{ mb: 1, fontWeight: 700 }}>
                        {card.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: tokens.muted, lineHeight: 1.65 }}>
                        {card.description}
                      </Typography>
                    </Box>

                    <Link
                      component={RouterLink}
                      to={primaryCtaTarget}
                      underline="none"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.75,
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        color: tokens.accent,
                        '&:hover': { textDecoration: 'underline' },
                      }}
                    >
                      {card.cta}
                      <ArrowForwardIcon sx={{ fontSize: 16 }} />
                    </Link>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>

        {/* Recovery Resources Section */}
        <Box id="resources" sx={{ py: { xs: 6, md: 8 } }}>
          <Container maxWidth={false} sx={{ maxWidth: 1080, px: { xs: 2.5, sm: 4.5 } }}>
            <Box sx={{ mb: 4 }}>
              <Typography
                variant="overline"
                sx={{
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  color: tokens.accent,
                  display: 'block',
                  mb: 0.75,
                }}
              >
                RECOVERY RESOURCES
              </Typography>
              <Typography variant="h2" sx={{ fontSize: { xs: '1.75rem', md: '2.15rem' }, mb: 1 }}>
                Read at your own pace.
              </Typography>
              <Typography sx={{ color: tokens.muted, maxWidth: '58ch' }}>
                Short reads for after a disaster or traumatic event. Start with whatever feels
                useful.
              </Typography>
            </Box>

            <Box
              sx={{
                p: { xs: 1.5, sm: 2.5 },
                borderRadius: '16px',
                border: `1px solid ${tokens.line}`,
                bgcolor: tokens.panel,
                boxShadow: tokens.shadowCard,
                display: 'flex',
                flexDirection: 'column',
                gap: 1.25,
              }}
            >
              {PUBLIC_RESOURCE_GUIDES.map((guide, index) => (
                <Accordion
                  key={guide.id}
                  defaultExpanded={index === 0}
                  disableGutters
                  elevation={0}
                  sx={{
                    borderRadius: '12px !important',
                    border: `1px solid ${tokens.line}`,
                    bgcolor: tokens.canvas,
                    '&::before': { display: 'none' },
                    overflow: 'hidden',
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon sx={{ color: tokens.muted }} />}
                    sx={{
                      px: 2,
                      py: 0.75,
                      '&.Mui-expanded': { bgcolor: tokens.wash },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '10px',
                          bgcolor: tokens.panel,
                          border: `1px solid ${tokens.line}`,
                          color: tokens.accent,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <MenuBookOutlinedIcon fontSize="small" />
                      </Box>
                      <Typography sx={{ fontWeight: 600, fontSize: '0.95rem', color: tokens.ink }}>
                        {guide.title}
                      </Typography>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 2.5, py: 2, bgcolor: tokens.panel }}>
                    <Typography variant="body2" sx={{ color: tokens.muted, lineHeight: 1.7 }}>
                      {guide.body}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          </Container>
        </Box>

        {/* Privacy Section */}
        <Box id="privacy" sx={{ pb: { xs: 6, md: 9 } }}>
          <Container maxWidth={false} sx={{ maxWidth: 1344, px: { xs: 2.5, sm: 4.5, lg: 8 } }}>
            <Box
              sx={{
                p: { xs: 3, sm: 5 },
                borderRadius: '16px',
                border: `1px solid ${tokens.line}`,
                bgcolor: tokens.wash,
              }}
            >
              <Grid container spacing={4} alignItems="center">
                <Grid size={{ xs: 12, md: 6 }}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: '12px',
                      bgcolor: tokens.panel,
                      border: `1px solid ${tokens.line}`,
                      color: tokens.accent,
                      display: 'grid',
                      placeItems: 'center',
                      mb: 2,
                    }}
                  >
                    <ShieldOutlinedIcon fontSize="small" />
                  </Box>
                  <Typography variant="h2" sx={{ fontSize: { xs: '1.7rem', md: '2rem' }, mb: 1.5 }}>
                    Your space is yours.
                  </Typography>
                  <Typography sx={{ color: tokens.muted, lineHeight: 1.65 }}>
                    You don&apos;t have to tell the whole story to ask for support. Share as much or
                    as little as you want, and pause whenever you need to.
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
                    {[
                      "See who you're speaking with before you share.",
                      'Choose one-on-one messaging or encrypted video.',
                      'Counsellor accounts are verified by administrators before listing.',
                    ].map((point) => (
                      <Box
                        key={point}
                        sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25 }}
                      >
                        <CheckOutlinedIcon sx={{ fontSize: 18, color: tokens.accent, mt: 0.25 }} />
                        <Typography
                          variant="body2"
                          sx={{ color: tokens.ink, fontSize: '0.9375rem' }}
                        >
                          {point}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </Container>
        </Box>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          bgcolor: tokens.panel,
          borderTop: `1px solid ${tokens.line}`,
          py: 3.5,
        }}
      >
        <Container
          maxWidth={false}
          sx={{
            maxWidth: 1344,
            px: { xs: 2.5, sm: 4.5, lg: 8 },
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <BrandMark size="sm" to="/" />
          <Typography variant="body2" sx={{ color: tokens.muted }}>
            Emotional support after disasters and traumatic events.
          </Typography>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Link
              href="#privacy"
              underline="none"
              sx={{ fontSize: '0.875rem', fontWeight: 500, color: tokens.ink }}
            >
              Privacy
            </Link>
            <Link
              component={RouterLink}
              to="/login"
              underline="none"
              sx={{ fontSize: '0.875rem', fontWeight: 500, color: tokens.ink }}
            >
              Counsellor sign in
            </Link>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default HomePage;
