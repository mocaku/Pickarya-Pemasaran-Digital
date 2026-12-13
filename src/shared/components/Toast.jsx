function Toast({ message }) {
  if (!message) return null
  return (
    <div className="pk-toast" role="status" aria-live="polite">
      {message}
    </div>
  )
}
export default Toast
