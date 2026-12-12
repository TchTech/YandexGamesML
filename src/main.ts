import catalog from "../data/catalog.json" with { type: "json" }
import { rankGames } from "./ranking/index.ts"
import { mountApp } from "./ui/index.ts"

const root = document.querySelector<HTMLElement>("#app")
if (!root) throw new Error("Missing #app mount point")

mountApp(root, catalog, rankGames)
