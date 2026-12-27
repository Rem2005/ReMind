// src/pages/ResourcesPage.tsx
import React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  CardContent,
  Link,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PlayCircleOutlineOutlinedIcon from '@mui/icons-material/PlayCircleOutlineOutlined';
import { useThemeMode } from '../hooks/useThemeMode';

const READING_MODULES = [
  {
    id: 'feelings',
    title: 'Making sense of how you feel',
    body: 'After a disaster, you might feel on edge, tired, distracted, or numb. Reactions can vary from person to person and day to day. If you would like support, you can talk about what you are noticing without describing the event itself.',
  },
  {
    id: 'steadiness',
    title: 'Finding a little steadiness',
    body: 'Grounding routines such as slow breathing, regular meals, hydration, and limiting repeated news updates can help restore a sense of physical steadiness while everything else feels uncertain.',
  },
  {
    id: 'preparing',
    title: 'Preparing for a counselling session',
    body: 'You do not need to arrive with everything organized. Writing down one question or mentioning how sleep and energy have felt this week is more than enough to start.',
  },
];

const CURATED_SECTIONS = [
  {
    heading: 'Books & Guides',
    icon: <AutoStoriesOutlinedIcon fontSize="small" />,
    items: [
      {
        title: 'Coping With Trauma Post-Disaster',
        url: 'https://files.hudexchange.info/resources/documents/OHC-DR-Toolkit-Coping-with-Trauma-Post-Disaster.pdf',
      },
      {
        title: 'Taking Care of Your Emotional Health after a Disaster',
        url: 'https://www.redcross.org/content/dam/redcross/atg/PDF_s/Preparedness___Disaster_Recovery/General_Preparedness___Recovery/Emotional/Recovering_Emotionally_-_Large_Print.pdf',
      },
      {
        title: 'Recovering from Disaster (FEMA Guide)',
        url: 'https://www.fema.gov/pdf/areyouready/recovering_from_disaster.pdf',
      },
      {
        title: 'PTSD and CPTSD Self-Help Guide',
        url: 'https://www.livewellsouthwest.co.uk/wp-content/uploads/2021/08/moodjuice-PTSD-Booklet.pdf',
      },
    ],
  },
  {
    heading: 'Videos',
    icon: <PlayCircleOutlineOutlinedIcon fontSize="small" />,
    items: [
      {
        title: 'Mental Health Awareness',
        url: 'https://www.youtube.com/watch?v=wqC1ow0GhZ0&t=1s',
      },
      {
        title: 'Videos on Mental Health After Natural Disasters',
        url: 'https://www.youtube.com/watch?v=a4uoGr1P_hQ',
      },
      {
        title: 'Mental Health Education Video',
        url: 'https://www.youtube.com/watch?v=K-LMPSI6HXE',
      },
    ],
  },
  {
    heading: 'Blog Posts & Articles',
    icon: <ArticleOutlinedIcon fontSize="small" />,
    items: [
      {
        title: 'How to mentally and emotionally recover after a natural disaster',
        url: 'https://www.redcross.org/get-help/disaster-relief-and-recovery-services/recovering-emotionally.html',
      },
      {
        title: 'Mental Health Effects of Natural Disasters',
        url: 'https://www.nimh.nih.gov/health/topics/coping-with-traumatic-events',
      },
      {
        title: 'Recovering from disasters',
        url: 'https://www.apa.org/topics/disasters-trauma/recovering',
      },
      {
        title: 'Protecting Your (and Your Kids’) Mental Health After a Natural Disaster',
        url: 'https://www.unicef.org/parenting/mental-health/supporting-your-childs-mental-health-after-disaster',
      },
    ],
  },
];

const ResourcesPage: React.FC = () => {
  const { tokens } = useThemeMode();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h4" component="h1" sx={{ mb: 0.75, fontWeight: 700 }}>
          Mental Health Resources
        </Typography>
        <Typography variant="body1" sx={{ color: tokens.muted }}>
          Short reads and curated guides for after a disaster or traumatic event. Start with
          whatever feels useful.
        </Typography>
      </Box>

      {/* Expandable Short Reads (Figma #resources layout) */}
      <Card>
        <CardContent
          sx={{ p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 1.25 }}
        >
          {READING_MODULES.map((item, idx) => (
            <Accordion
              key={item.id}
              defaultExpanded={idx === 0}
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
                  py: 0.5,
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
                    {item.title}
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 2.5, py: 2, bgcolor: tokens.panel }}>
                <Typography variant="body2" sx={{ color: tokens.muted, lineHeight: 1.7 }}>
                  {item.body}
                </Typography>
              </AccordionDetails>
            </Accordion>
          ))}
        </CardContent>
      </Card>

      {/* Curated External Recovery Guides */}
      {CURATED_SECTIONS.map((section) => (
        <Card key={section.heading}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5 }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: '10px',
                  bgcolor: tokens.wash,
                  color: tokens.accent,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {section.icon}
              </Box>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
                {section.heading}
              </Typography>
            </Box>

            <List disablePadding>
              {section.items.map((item, index) => (
                <ListItem
                  key={item.url}
                  disablePadding
                  divider={index < section.items.length - 1}
                  sx={{ borderColor: tokens.line }}
                >
                  <Link
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="none"
                    sx={{
                      width: '100%',
                      py: 1.5,
                      px: 1,
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      color: tokens.ink,
                      '&:hover': {
                        bgcolor: tokens.wash,
                        color: tokens.accent,
                      },
                    }}
                  >
                    <ListItemText
                      primary={item.title}
                      primaryTypographyProps={{ fontSize: '0.9375rem', fontWeight: 500 }}
                    />
                    <OpenInNewIcon sx={{ fontSize: 16, color: tokens.muted, flexShrink: 0 }} />
                  </Link>
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      ))}

      <Typography variant="body2" sx={{ color: tokens.muted }}>
        These resources are general information, not emergency support. If you&apos;re in immediate
        danger, contact your local emergency services.
      </Typography>
    </Box>
  );
};

export default ResourcesPage;
