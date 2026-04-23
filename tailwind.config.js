export default {
    content: ["./index.html", "./src/**/*.{ts,tsx}"],
    theme: {
        extend: {
            colors: {
                surface: "#101417",
                panel: "#151b1f",
                border: "#2c343b",
                ink: "#ebf0f3",
                muted: "#8b9aa7",
                accent: "#e95f2d",
                signal: "#0fa58c",
                warning: "#d6a73a",
                danger: "#dd4d4d"
            },
            fontFamily: {
                display: ["Barlow Condensed", "sans-serif"],
                body: ["IBM Plex Sans", "sans-serif"]
            },
            boxShadow: {
                panel: "0 12px 30px rgba(0, 0, 0, 0.28)"
            },
            backgroundImage: {
                grid: "linear-gradient(rgba(203,214,222,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(203,214,222,0.06) 1px, transparent 1px)"
            }
        }
    },
    plugins: []
};
