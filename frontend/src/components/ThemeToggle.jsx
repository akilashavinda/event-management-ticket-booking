import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

function ThemeToggle() {
    const [theme, setTheme] = useState(
        () => document.documentElement.getAttribute("data-theme") || "light"
    );

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        try {
            localStorage.setItem("theme", theme);
        } catch (error) {
            console.error("Unable to save theme:", error);
        }
    }, [theme]);

    const toggleTheme = () => {
        const root = document.documentElement;

        // Smooth colour fade for the whole page while switching
        root.classList.add("theme-switching");
        setTimeout(() => root.classList.remove("theme-switching"), 600);

        setTheme((current) => (current === "light" ? "dark" : "light"));
    };

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={
                theme === "light"
                    ? "Switch to dark mode"
                    : "Switch to light mode"
            }
            title={theme === "light" ? "Dark mode" : "Light mode"}
        >
            <Sun size={18} className="theme-icon theme-icon-sun" />
            <Moon size={18} className="theme-icon theme-icon-moon" />
        </button>
    );
}

export default ThemeToggle;