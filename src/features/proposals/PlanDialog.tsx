import { useState } from 'react'
import type { PlanChoice, ProposalPlan, SystemChoices } from '../../api/types'
import { FieldGrid, FormDialog, FormSection, SelectField, useFormSending } from '../../components/form'

const toOptions = (names: string[] = []) => names.map((name) => ({ value: name, label: name }))

export interface PlanDialogProps {
  letter: string
  /** The plan to change. Left out to add one. */
  plan?: ProposalPlan
  choices: SystemChoices['plans']
  /** Works out the new plan. The window stays open with an error if this fails. */
  onSave: (choice: PlanChoice) => Promise<unknown>
  onClose: () => void
}

/** Picks a lender and one of its plans. */
export function PlanDialog({ letter, plan, choices, onSave, onClose }: PlanDialogProps) {
  // A plan that is no longer on offer has to be picked again.
  const known = plan && choices[plan.company]?.includes(plan.name)
  const [start] = useState<PlanChoice>(
    known ? { company: plan.company, name: plan.name } : { company: '', name: '' },
  )
  const [choice, setChoice] = useState(start)
  const [tried, setTried] = useState(false)
  const { state, send } = useFormSending()

  return (
    <FormDialog
      title={plan ? `Change Plan ${letter}` : `Add Plan ${letter}`}
      description="Its figures are worked out again when you save."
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
            label="Company"
            required
            options={toOptions(Object.keys(choices))}
            value={choice.company}
            onChange={(company) => setChoice({ company, name: choices[company]?.[0] ?? '' })}
            error={tried && !choice.company ? 'Pick a company' : undefined}
          />
          <SelectField
            label="Plan"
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
