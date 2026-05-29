import * as React from "react"
import { addPropertyControls, ControlType } from "framer"

type Props = {
    relayUrl: string
    productId: string
    label: string
    background: string
    color: string
    radius: number
}

export default function MakePayButton(props: Props) {
    const [loading, setLoading] = React.useState(false)

    async function startCheckout() {
        if (!props.relayUrl || !props.productId || loading) return
        setLoading(true)
        try {
            const response = await fetch(props.relayUrl.replace(/\/+$/, "") + "/checkout", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                    productId: props.productId,
                    metadata: { sourceUrl: window.location.href },
                }),
            })
            const body = await response.json()
            if (!response.ok) throw new Error(body.error || "MakePay checkout failed.")
            window.location.href = body.url
        } catch (error) {
            setLoading(false)
            console.error(error)
        }
    }

    return (
        <button
            type="button"
            onClick={startCheckout}
            disabled={loading}
            style={{
                width: "100%",
                height: "100%",
                border: 0,
                borderRadius: props.radius,
                background: props.background,
                color: props.color,
                font: "inherit",
                cursor: loading ? "wait" : "pointer",
                opacity: loading ? 0.72 : 1,
            }}
        >
            {loading ? "Opening..." : props.label}
        </button>
    )
}

MakePayButton.defaultProps = {
    relayUrl: "https://payments.example.com",
    productId: "launch_offer",
    label: "Pay with MakePay",
    background: "#111111",
    color: "#ffffff",
    radius: 8,
}

addPropertyControls(MakePayButton, {
    relayUrl: { type: ControlType.String, title: "Relay URL" },
    productId: { type: ControlType.String, title: "Product ID" },
    label: { type: ControlType.String, title: "Label" },
    background: { type: ControlType.Color, title: "Background" },
    color: { type: ControlType.Color, title: "Text" },
    radius: { type: ControlType.Number, title: "Radius", min: 0, max: 32 },
})

