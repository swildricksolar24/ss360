/** Moves to the first field with an error. Waits a frame, so call it right after marking the errors. */
export function goToFirstError(form: HTMLElement | null) {
  requestAnimationFrame(() => {
    const field = form?.querySelector('.Mui-error')?.closest('.MuiFormControl-root')
    field?.querySelector<HTMLElement>('input, textarea, [role="combobox"]')?.focus()
  })
}
