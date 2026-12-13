import hi from "../../assets/pika/hi.webp"
import confused from "../../assets/pika/confused.webp"
import sad from "../../assets/pika/sad.webp"
import happy from "../../assets/pika/happy.webp"
import sparkle from "../../assets/pika/sparkle.webp"
import neutral from "../../assets/pika/neutral.webp"
import excited from "../../assets/pika/excited.webp"
import angry from "../../assets/pika/angry.webp"

const expressions = { hi, confused, sad, happy, sparkle, neutral, excited, angry }

export default function Pika({ mood = "neutral", className = "", alt = "", loading = "lazy" }) {
  return <img src={expressions[mood] || neutral} className={`pk-pika ${className}`} alt={alt} loading={loading} decoding="async" draggable={false} />
}
