/** Il mittente delle email mandate per conto di un'attività: «Nome via Grand Route», senza ripetersi se si chiama già così. */
export function senderName(name: string): string {
  return /^grand[\s-]*route$/i.test(name.trim()) ? "Grand Route" : `${name.trim()} via Grand Route`;
}
