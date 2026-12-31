import Box from '@mui/material/Box'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { visuallyHidden } from '@mui/utils'
import { formatNumber } from '../../lib/format'
import { layout, textStyle } from '../../theme'
import { productionByMonth } from './savings'

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** What the panels make each month of their first year. The best month has its number on it. */
export function ProductionChart({ yearlyKwh }: { yearlyKwh: number }) {
  const made = productionByMonth(yearlyKwh)
  const most = Math.max(...made)
  return (
    <Box component="figure" sx={{ position: 'relative', m: 0, breakInside: 'avoid' }}>
      <Typography component="figcaption" variant="subtitle2" sx={{ mb: 1 }}>
        Est. Monthly Production in Year 1 (kWh)
      </Typography>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
          height: layout.productionChartHeight,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {made.map((kwh, i) => (
          <Tooltip key={months[i]} title={`${months[i]}: ${formatNumber(kwh)} kWh`} placement="top">
            {/* The whole column answers to the mouse, not only the bar. */}
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                '&:hover > div': { opacity: 0.8 },
              }}
            >
              {kwh === most && (
                <Box component="span" sx={{ ...textStyle.tiny, color: 'text.primary', whiteSpace: 'nowrap' }}>
                  {formatNumber(kwh)}
                </Box>
              )}
              <Box
                sx={{
                  width: '60%',
                  maxWidth: 24,
                  // Leaves room for the number over the tallest.
                  height: `${(kwh / most) * 86}%`,
                  bgcolor: 'secondary.main',
                  borderRadius: '4px 4px 0 0',
                }}
              />
            </Box>
          </Tooltip>
        ))}
      </Box>
      <Box
        aria-hidden
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
          pt: 0.5,
          textAlign: 'center',
          color: 'text.secondary',
          ...textStyle.tiny,
        }}
      >
        {months.map((month) => (
          <span key={month}>{month}</span>
        ))}
      </Box>
      <Box component="table" sx={visuallyHidden}>
        <caption>Est. Monthly Production</caption>
        <tbody>
          {made.map((kwh, i) => (
            <tr key={months[i]}>
              <th scope="row">{months[i]}</th>
              <td>{formatNumber(kwh)} kWh</td>
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  )
}
