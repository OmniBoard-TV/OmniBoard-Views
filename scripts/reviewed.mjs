// Only open audited contributions in the offline lab and screenshot job.
// The public directory may contain additional, untrusted submissions.
export function reviewed(item) {
  return (
    item.official ||
    (item.id === 'scene-notes' &&
      item.sha256 === 'ef45a20a2841ad37732fc56eccecf0355ecf2391209b7e07b7972566ecc85190')
  )
}
