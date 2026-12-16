import Pika from "./Pika"

export default function ProfileEmptyState({ mood = "neutral", message }) {
  return <div className="pk-card pk-profile-empty">
    <Pika mood={mood} className="pk-pika-empty" />
    <p>{message}</p>
  </div>
}
