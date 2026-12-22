import HomeOutlined from '@mui/icons-material/HomeOutlined'
import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'

/** The live portal's background size, 1728 × 997. */
const shape = '1728 / 997'

/** A background picture. "default" is the portal's own, which the prototype doesn't have. */
export function BackgroundPicture({ image }: { image: string }) {
  return image === 'default' ? (
    <Box
      sx={{
        aspectRatio: shape,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'st.accentBg',
        color: 'secondary.main',
      }}
    >
      <HomeOutlined fontSize="large" />
    </Box>
  ) : (
    <Box
      component="img"
      src={image}
      alt=""
      sx={{ display: 'block', width: '100%', aspectRatio: shape, objectFit: 'cover' }}
    />
  )
}

/** Where each template puts its color band. Drafts: the live designs weren't copied. */
const bands: Record<string, object> = {
  '1': { top: 0, left: 0, right: 0, height: '38%' },
  '2': { top: 0, left: 0, bottom: 0, width: '45%' },
  '3': { bottom: 0, left: 0, right: 0, height: '38%' },
}

export interface ProposalCoverProps {
  template: string
  background: string
  logo: string | null
  primaryColor: string
  secondaryColor: string
}

/** A small drawing of a proposal's cover, with the dealer's logo, colors and picture. */
export function ProposalCover({
  template,
  background,
  logo,
  primaryColor,
  secondaryColor,
}: ProposalCoverProps) {
  const theme = useTheme()
  return (
    <Box sx={{ position: 'relative' }}>
      <BackgroundPicture image={background} />
      <Box
        sx={{
          position: 'absolute',
          ...bands[template],
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 0.5,
          px: 1.5,
        }}
        // The dealer's own colors, not the app's.
        style={{ backgroundColor: primaryColor, color: theme.palette.getContrastText(primaryColor) }}
      >
        {logo ? (
          <Box
            component="img"
            src={logo}
            alt=""
            sx={{ maxWidth: '80%', maxHeight: '45%', objectFit: 'contain', objectPosition: 'left' }}
          />
        ) : (
          <Typography variant="subtitle2" component="span" noWrap>
            Your logo
          </Typography>
        )}
        <Box sx={{ width: '40%', height: 4 }} style={{ backgroundColor: secondaryColor }} />
      </Box>
    </Box>
  )
}
