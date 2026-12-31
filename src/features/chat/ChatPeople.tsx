import AddIcon from '@mui/icons-material/Add'
import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import OpenInNew from '@mui/icons-material/OpenInNew'
import SearchIcon from '@mui/icons-material/Search'
import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import InputAdornment from '@mui/material/InputAdornment'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useId, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import type { ChatCampaign, ChatPerson } from '../../api/types'
import { ActionsMenu, CountBadge } from '../../components/data'
import { visuallyHiddenSx } from '../../components/form/fieldLayout'
import { formatDate } from '../../lib/format'
import { campaignPath, chatPath } from '../../lib/paths'
import { summary } from './message'

type Shown = 'all' | 'unread' | 'mention'

export interface ChatPeopleProps {
  people: ChatPerson[]
  /** Whose conversation is open. */
  openId: string | null
  onChange: (change: { ids: string[]; favorite?: boolean; read?: true }) => void
  /** Messages sent to several people, newest first. */
  campaigns: ChatCampaign[]
  openCampaignId?: string
  /** Starts a message to several people. Left out while one is being written. */
  onMessageSeveral?: () => void
}

/** Everyone the office can write to, favorites first. A name opens the conversation. */
export function ChatPeople({
  people,
  openId,
  onChange,
  campaigns,
  openCampaignId,
  onMessageSeveral,
}: ChatPeopleProps) {
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState<Shown>('all')
  const text = search.trim().toLowerCase()
  const matching = people
    .filter((p) => `${p.name} ${p.company} ${p.email}`.toLowerCase().includes(text))
    .filter((p) => (shown === 'unread' ? p.unread > 0 : shown === 'mention' ? p.mentioned : true))
    .sort(
      (a, b) =>
        (b.lastMessage?.sentAt ?? '').localeCompare(a.lastMessage?.sentAt ?? '') ||
        a.name.localeCompare(b.name),
    )
  const groups = [
    { title: 'Favorites', members: matching.filter((p) => p.favorite) },
    { title: 'Users', members: matching.filter((p) => !p.favorite) },
  ].filter((g) => g.members.length > 0)
  // As on live, only among everything.
  const sent = shown === 'all' ? campaigns.filter((c) => c.name.toLowerCase().includes(text)) : []

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0, flex: 1 }}>
      <Box
        sx={{
          p: 1.5,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Button
          variant="outlined"
          endIcon={<AddIcon />}
          onClick={onMessageSeveral}
          disabled={!onMessageSeveral}
        >
          Message Multiple Contacts
        </Button>
        <TextField
          size="small"
          type="search"
          placeholder="Search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            htmlInput: { 'aria-label': 'Search people' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'space-between' }}>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="secondary"
            value={shown}
            onChange={(_, value: Shown | null) => value && setShown(value)}
            aria-label="Show"
          >
            <ToggleButton value="all">All</ToggleButton>
            <ToggleButton value="unread">Unread</ToggleButton>
            <ToggleButton value="mention">Mention</ToggleButton>
          </ToggleButtonGroup>
          <Button
            size="small"
            color="secondary"
            component={RouterLink}
            to={openId ? chatPath(openId) : '/chat'}
            target="_blank"
            // The new tab starts signed in as the same person.
            rel="opener"
            endIcon={<OpenInNew />}
          >
            Open Chat in New Tab
          </Button>
        </Box>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pb: 1 }}>
        {groups.map((g) => (
          <Group key={g.title} {...g} openId={openId} onChange={onChange} />
        ))}
        {sent.length > 0 && <Campaigns campaigns={sent} openId={openCampaignId} />}
        {groups.length === 0 && sent.length === 0 && (
          <Typography color="textSecondary" sx={{ p: 1.5 }}>
            {shown === 'all' || text ? 'Nobody matches.' : 'You are all caught up.'}
          </Typography>
        )}
      </Box>
    </Box>
  )
}

interface GroupProps extends Pick<ChatPeopleProps, 'openId' | 'onChange'> {
  title: string
  members: ChatPerson[]
}

function Group({ title, members, openId, onChange }: GroupProps) {
  const titleId = useId()
  return (
    <>
      <Typography id={titleId} variant="subtitle2" component="h2" sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
        {title} ({members.length})
      </Typography>
      <List aria-labelledby={titleId} disablePadding>
        {members.map((p) => (
          <ListItem
            key={p.id}
            disablePadding
            secondaryAction={
              <ActionsMenu
                dots
                label={`Actions for ${p.name}`}
                actions={[
                  p.favorite
                    ? {
                        label: 'Remove from Favorites',
                        onSelect: () => onChange({ ids: [p.id], favorite: false }),
                      }
                    : {
                        label: 'Add to Favorites',
                        onSelect: () => onChange({ ids: [p.id], favorite: true }),
                      },
                  {
                    label: 'Mark as Read',
                    onSelect: () => onChange({ ids: [p.id], read: true }),
                    disabled: p.unread === 0,
                  },
                ]}
              />
            }
          >
            <ListItemButton
              component={RouterLink}
              to={chatPath(p.id)}
              selected={p.id === openId}
              aria-current={p.id === openId ? 'true' : undefined}
              sx={{ gap: 1.5, py: 1 }}
            >
              <Badge
                variant="dot"
                color="secondary"
                invisible={!p.online}
                sx={{ alignSelf: 'flex-start', mt: 1.25 }}
              >
                <Box sx={{ width: 4 }} />
              </Badge>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                  <Typography noWrap sx={{ flex: 1, fontWeight: p.unread ? 600 : 500 }}>
                    {p.name}
                  </Typography>
                  {p.lastMessage && (
                    <Typography variant="caption" color="textSecondary" noWrap>
                      {formatDate(p.lastMessage.sentAt)}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" color="textSecondary" noWrap sx={{ flex: 1 }}>
                    {p.lastMessage?.text ?? p.company}
                  </Typography>
                  {p.unread > 0 && (
                    <>
                      <CountBadge count={p.unread} />
                      <Box component="span" sx={visuallyHiddenSx}>
                        unread
                      </Box>
                    </>
                  )}
                </Box>
              </Box>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </>
  )
}

interface CampaignsProps {
  campaigns: ChatCampaign[]
  openId?: string
}

function Campaigns({ campaigns, openId }: CampaignsProps) {
  const titleId = useId()
  return (
    <>
      <Typography id={titleId} variant="subtitle2" component="h2" sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
        Campaigns ({campaigns.length})
      </Typography>
      <List aria-labelledby={titleId} disablePadding>
        {campaigns.map((c) => (
          <ListItem key={c.id} disablePadding>
            <ListItemButton
              component={RouterLink}
              to={campaignPath(c.id)}
              selected={c.id === openId}
              aria-current={c.id === openId ? 'true' : undefined}
              sx={{ gap: 1.5, py: 1 }}
            >
              <CampaignOutlined fontSize="small" color="action" sx={{ alignSelf: 'flex-start', mt: 0.25 }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                  <Typography noWrap sx={{ flex: 1, fontWeight: 600 }}>
                    {c.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" noWrap>
                    {formatDate(c.sentAt)}
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary" noWrap>
                  {summary(c)}
                </Typography>
              </Box>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </>
  )
}
