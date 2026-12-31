import { useState } from 'react'
import type { PlanChoice, SystemChoices } from '../../api/types'
import { FieldGrid, FormDialog, FormSection, SelectField, useFormSending } from '../../components/form'

const toOptions = (names: string[] = []) => names.map((name) => ({ value: name, label: name }))

export interface PlanDialogProps {
  letter: string
  choices: SystemChoices['plans']
  /** Works out the new plan. The window stays open with an error if this fails. */
  onSave: (choice: PlanChoice) => Promise<unknown>
  onClose: () => void
}

/** Adds a plan: a lender and one of its plans. Later changes are made in the plan's column. */
export function PlanDialog({ letter, choices, onSave, onClose }: PlanDialogProps) {
  const [start] = useState<PlanChoice>({ company: '', name: '' })
  const [choice, setChoice] = useState(start)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()

  return (
    <FormDialog
      title={`Add Plan ${letter}`}
      description="Its figures are worked out when you save."
      size="sm"
      submitLabel="Save"
      dirty={choice !== start}
      state={state}
      failedMessage="Couldn't save the plan. Check your connection and try again."
      onClose={onClose}
      onSubmit={() => {
        setTried(true)
        if (choice.company)
          void send(async () => {
            await onSave(choice)
          })
      }}
    >
      <FormSection title="Financing" headingLevel={3}>
        <FieldGrid columns={1}>
          <SelectField
            label="Plan Type"
            required
            options={toOptions(Object.keys(choices))}
            value={choice.company}
            onChange={(company) => setChoice({ company, name: choices[company]?.[0] ?? '' })}
            error={tried && !choice.company ? 'Pick a plan type' : undefined}
          />
          <SelectField
            label="Plan Name"
            required
            options={toOptions(choices[choice.company])}
            value={choice.name}
            onChange={(name) => setChoice({ ...choice, name })}
            disabled={!choice.company}
          />
        </FieldGrid>
      </FormSection>
    </FormDialog>
  )
}
