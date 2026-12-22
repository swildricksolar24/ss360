import { useCallback, useState, type ReactNode } from 'react'
import type {
  NewUser,
  PortalRole,
  ProjectKind,
  ProposalDefaults,
  RolePermissions,
  SystemChoices,
  UserDetail,
} from '../../api/types'
import { StatusChip } from '../../components/data'
import {
  ConditionalField,
  FieldGrid,
  FormDialog,
  FormSection,
  SelectField,
  TextField,
  useFormSending,
} from '../../components/form'
import { isPhone } from '../../lib/phone'
import { emailProblem } from '../auth/authRules'
import { EquipmentSections, MarkupSection, UseDefaultsCheckbox } from '../settings/DefaultsFields'
import { Facts } from '../settings/Facts'
import { KindSwitch } from '../settings/SwitchBetween'
import { markups, setFromForm, setProblems, setToForm, type DefaultsForm } from '../settings/systemDefaults'
import type { Problems } from '../settings/useSettingsForm'
import { PermissionGrid } from './PermissionGrid'
import { samePermissions } from './permissions'
import { maxRoleName, roleNameProblem } from './roleName'

/** The live window's tabs, and the fields whose problems each one shows. */
const tabs = [
  { value: 'details', label: 'User Details', fields: ['name', 'email', 'phone'] as string[] },
  { value: 'system', label: 'System Settings', fields: [...markups] as string[] },
  { value: 'config', label: 'Config Settings', fields: ['newRoleName'] as string[] },
] as const
type Tab = (typeof tabs)[number]['value']

/** The live form's limits. Email has none there. */
const limits = { name: 100, email: 100, phone: 14, deactivateNotes: 250 }

export interface UserDialogProps {
  /** The user to edit. Leave out to add one. */
  existing?: UserDetail
  /** Roles to pick from. The first is picked for a new user. */
  roles: PortalRole[]
  /** Names already in use, active or not. */
  roleNames: string[]
  /** Emails that already have a user. */
  takenEmails: string[]
  /** What a new user starts with: Settings → System → New User Default. Theirs, when editing. */
  defaults: Record<ProjectKind, ProposalDefaults>
  choices: SystemChoices
  /** Other things to do with an existing user, beside the title. */
  actions?: ReactNode
  /** Saves the user. The window stays open with an error if this fails. */
  onSubmit: (user: NewUser, deactivateNotes: string) => Promise<void>
  onClose: () => void
}

/**
 * Add User and Edit User, with the live window's three tabs. Only User Details has to be filled in.
 * For a new user, the others start from the new user defaults and from the role that is picked.
 */
export function UserDialog(props: UserDialogProps) {
  const { existing, roleNames, takenEmails, choices, actions, onSubmit, onClose } = props
  // Someone can keep a role that nobody new can get.
  const roles =
    existing && !props.roles.some((r) => r.id === existing.role.id)
      ? [existing.role, ...props.roles]
      : props.roles
  const [start] = useState(() => ({
    roleId: (existing?.role ?? roles[0]).id,
    name: existing?.user.name ?? '',
    email: existing?.user.email ?? '',
    phone: existing?.user.phone ?? '',
    // Not set until it's typed in, because deactivating from this window fills in the saved note.
    deactivateNotes: undefined as string | undefined,
    defaults: {
      residential: setToForm(props.defaults.residential),
      // Markup is one set for both kinds here, as on the live window.
      commercial: {
        ...setToForm(props.defaults.commercial),
        ...markupOf(setToForm(props.defaults.residential)),
      },
    },
    permissions: (existing?.role ?? roles[0]).permissions,
    newRoleName: '',
  }))
  const [values, setValues] = useState(start)
  const [problems, setProblemsShown] = useState<Problems>({})
  const [tab, setTab] = useState<Tab>('details')
  const [kind, setKind] = useState<ProjectKind>('residential')
  const { state, send } = useFormSending()

  const role = roles.find((r) => r.id === values.roleId)!
  const customRole = !samePermissions(values.permissions, role.permissions)

  function change(update: Partial<typeof values>) {
    setValues((v) => ({ ...v, ...update }))
    setProblemsShown((p) => ({ ...p, ...cleared(update) }))
  }
  const setPermissions = useCallback(
    (permissions: RolePermissions) => setValues((v) => ({ ...v, permissions })),
    [],
  )
  function changeDefaults(update: Partial<DefaultsForm>, which: ProjectKind[]) {
    setValues((v) => {
      const defaults = { ...v.defaults }
      for (const k of which) defaults[k] = { ...defaults[k], ...update }
      return { ...v, defaults }
    })
    setProblemsShown((p) => ({ ...p, ...cleared(update) }))
  }

  function check(): Problems {
    const email = values.email.trim()
    return {
      name: values.name.trim() ? undefined : "Enter the user's name",
      email: existing
        ? undefined
        : !email
          ? "Enter the user's email"
          : takenEmails.some((e) => e.toLowerCase() === email.toLowerCase())
            ? 'There is already a user with this email'
            : emailProblem(email),
      phone: isPhone(values.phone) ? undefined : 'Enter a 10-digit phone number',
      ...setProblems(values.defaults.residential),
      newRoleName: customRole ? roleNameProblem(values.newRoleName, roleNames) : undefined,
    }
  }

  function submit() {
    const found = check()
    setProblemsShown(found)
    const bad = tabs.filter((t) => t.fields.some((f) => found[f]))
    if (bad.length > 0) {
      // Stay on this tab if it has a problem. Otherwise show the first one that does.
      if (!bad.some((t) => t.value === tab)) setTab(bad[0].value)
      return
    }
    void send(() =>
      onSubmit(
        {
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          roleId: role.id,
          newRole: customRole ? { name: values.newRoleName.trim(), permissions: values.permissions } : null,
          defaults: {
            residential: setFromForm(values.defaults.residential),
            commercial: setFromForm(values.defaults.commercial),
          },
        },
        notes.trim(),
      ),
    )
  }

  const notes = values.deactivateNotes ?? existing?.deactivateNotes ?? ''

  const text = (field: 'name' | 'email' | 'phone') => ({
    value: values[field],
    onChange: (event: { target: { value: string } }) => change({ [field]: event.target.value }),
    error: problems[field],
    slotProps: { htmlInput: { maxLength: limits[field] } },
  })

  return (
    <FormDialog
      title={existing ? 'Edit User' : 'Add User'}
      description={
        existing && (
          <>
            {existing.user.name} <StatusChip label={existing.user.status} />
          </>
        )
      }
      actions={actions}
      submitLabel={existing ? 'Save changes' : 'Add User'}
      onSubmit={submit}
      onClose={onClose}
      dirty={JSON.stringify(values) !== JSON.stringify(start)}
      state={state}
      failedMessage={`Couldn't ${existing ? 'save the changes' : 'add the user'}. Check your connection and try again.`}
      tabs={{ items: [...tabs], value: tab, onChange: (next) => setTab(next as Tab) }}
    >
      {tab === 'details' && (
        <FormSection title="User Details" headingLevel={3}>
          <FieldGrid columns={2}>
            <SelectField
              label="Role"
              required
              options={roles.map((r) => ({ value: r.id, label: r.name }))}
              value={values.roleId}
              onChange={(roleId) =>
                change({
                  roleId,
                  permissions: roles.find((r) => r.id === roleId)!.permissions,
                  newRoleName: '',
                })
              }
              helperText={
                customRole ? 'Permissions were changed on Config Settings.' : 'Sets what they can see and do.'
              }
            />
            <TextField {...text('name')} label="Name" required helperText="Full legal name" />
            {!existing && <TextField {...text('email')} label="Email" type="email" required />}
            <TextField {...text('phone')} label="Phone" type="tel" required />
          </FieldGrid>
          {existing && (
            <Facts
              facts={[['Email', existing.user.email]]}
              note="They sign in with this email, so it can't be changed."
            />
          )}
          {existing?.user.status === 'Inactive' && (
            <TextField
              label="Deactivate Notes"
              multiline
              minRows={3}
              value={notes}
              onChange={(event) => change({ deactivateNotes: event.target.value })}
              helperText={`${notes.length} of ${limits.deactivateNotes} characters`}
              slotProps={{ htmlInput: { maxLength: limits.deactivateNotes } }}
            />
          )}
        </FormSection>
      )}

      {tab === 'system' && (
        <>
          <MarkupSection
            headingLevel={3}
            set={values.defaults.residential}
            onChange={(update) => changeDefaults(update, ['residential', 'commercial'])}
            problem={(field) => problems[field]}
          />
          <KindSwitch value={kind} onChange={setKind} />
          <EquipmentSections
            headingLevel={3}
            set={values.defaults[kind]}
            onChange={(update) => changeDefaults(update, [kind])}
            choices={choices}
          >
            <UseDefaultsCheckbox
              set={values.defaults[kind]}
              onChange={(update) => changeDefaults(update, [kind])}
            />
          </EquipmentSections>
        </>
      )}

      {tab === 'config' && (
        <FormSection
          title="Permissions"
          headingLevel={3}
          description={`${existing ? `This is what ${role.name} can do.` : `Starts with what ${role.name} can do.`} Changes are saved as a new role, so nobody else's access changes.`}
        >
          <ConditionalField value={customRole} showWhen={true} title="New role">
            <FieldGrid columns={2}>
              <TextField
                label="Role Name"
                required
                value={values.newRoleName}
                onChange={(event) => change({ newRoleName: event.target.value })}
                error={problems.newRoleName}
                slotProps={{ htmlInput: { maxLength: maxRoleName } }}
              />
            </FieldGrid>
          </ConditionalField>
          <PermissionGrid value={values.permissions} onChange={setPermissions} />
        </FormSection>
      )}
    </FormDialog>
  )
}

const cleared = (update: object) => Object.fromEntries(Object.keys(update).map((f) => [f, undefined]))

const markupOf = ({ markupType, hideCosts, ...set }: DefaultsForm) => ({
  markupType,
  hideCosts,
  ...Object.fromEntries(markups.map((m) => [m, set[m]])),
})
