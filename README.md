# zipcode-tw

[![Coverage](https://yongjhih.github.io/zipcode-tw/covpages/badge.svg)](https://yongjhih.github.io/zipcode-tw/covpages/)
[![MCP Pages: Connect](https://img.shields.io/badge/MCP%20Pages-Connect-238636?logo=github&logoColor=white)](https://yongjhih.github.io/ai-proxy/dashboard#add-url=https%3A%2F%2Fyongjhih.github.io%2Fzipcode-tw%2Fmcp)

台灣 3+3（6 碼）與 3 碼郵遞區號即時查詢、標準中文地址正規化、中華郵政英文地址翻譯與英文地址反查中文工具（GitHub Pages `/docs`、Node.js CLI、`.devcontainer`、`docker-wrapper`、`skills`、`covpages`、`MCP Pages`）。

底層採用現代化、無執行期相依的 [`tw-address-tools`](https://www.npmjs.com/package/tw-address-tools)（[`moskytw/zipcodetw`](https://github.com/moskytw/zipcodetw) 比對演算法的 3+3 現代 JavaScript 移植版，內建中華郵政門牌投遞規則、郵政信箱表與中英路名行政區對照表），並加上雙向 **英文地址反查中文與郵遞區號** 與 **純郵遞區號反查行政區** 引擎。

## 網頁版（GitHub Pages `/docs`）

- **100% 離線純前端運算**：無需後端 API、免驗證碼，直接載入打包於 `docs/data/` 的中華郵政對照表
- **單一欄位，隨貼隨打即時推測**：
  - 貼上完整地址、未分段字串、省略縣市／行政區、混用「台／臺」、全半形、中文數字或郵政信箱，即時顯示前綴 → 3 碼 → 3+3 六碼精確郵遞區號
  - 同時輸出 **標準化中文地址**（附拆解欄位標籤）與 **中華郵政英文地址**（支援切換是否含 `Taiwan (R.O.C.)`）
  - **英文地址反查**：貼上英文台灣或日本地址（如 `No. 1, Shifu Rd., Xinyi Dist., Taipei City`、`1-2-3 Jingumae, Shibuya-ku, Tokyo, Japan`）自動反推中文／日文地址並驗證郵遞區號
  - **日本地址與 7 碼郵遞區號（`〒NNN-NNNN`）**：內建日本郵便全 47 都道府縣、1,892 市區町村、127,626 筆離線資料（支援日文漢字、繁中異體字如「澀谷區」、7 碼郵遞區號與英文地址雙向轉換）
  - **Google Maps 雙向支援**：每筆查詢結果皆自動產生可開啟與一鍵複製的 Google Maps 連結；也可直接貼上台灣或日本 Google Maps 網址反解地址與郵遞區號（CLI 更支援自動展開 `maps.app.goo.gl` 短網址）
  - **批次貼上模式**：多行地址一次解析，並支援一鍵複製 TSV 表格（含 Google Maps 連結）
- **雙語與亮暗色介面**：繁體中文（預設）／English 切換，自動偵測並支援手動切換亮暗色佈景
- **URL 參數分享**：支援 `?q=臺北市信義區市府路1號&lang=zh-TW`
- **兩種 GitHub Pages 部署方式**：
  - **GitHub Actions（推薦）**：Repository **Settings → Pages** 設為 `GitHub Actions`，推送至 `main` 即由 [.github/workflows/pages.yml](.github/workflows/pages.yml) 自動執行測試、產出 `covpages` 覆蓋率網站、建置 `/docs` 與 MCP Pages 並部署
  - **Deploy from a branch**：選擇 Branch `main`、資料夾 `/docs` 亦可直接上線

## 開發與建置

```bash
npm install
npm run dev            # 複製字典資料並啟動 Vite 開發伺服器
npm test               # 執行單元測試
npm run test:coverage  # 執行單元測試並產出 coverage/lcov.info
npm run build          # 建置 GitHub Pages (/docs)、MCP 引擎與 CLI (dist/cli.mjs)
```

## CLI 指令列

```bash
./bin/zipcode-tw 臺北市信義區市府路1號
./bin/zipcode-tw 松江路100號 --markdown
./bin/zipcode-tw "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --json
./bin/zipcode-tw 110
./bin/zipcode-tw 基隆愛三路郵局第5號信箱 --zip
./bin/zipcode-tw 臺北市大安區忠孝東路四段100號 --en --no-country
./bin/zipcode-tw -i    # 互動模式
```

## Docker Wrapper

無需在本機安裝 Node.js，直接使用 Docker 或 Podman 執行 CLI：

```bash
./docker-wrapper 臺北市信義區市府路1號
./docker-wrapper 松江路100號 --markdown
./docker-wrapper --rebuild "No. 1, Shifu Rd., Xinyi Dist., Taipei City" --json
```

## DevContainer

本專案內建 [.devcontainer/devcontainer.json](.devcontainer/devcontainer.json)，可直接於 VS Code Dev Containers 或 GitHub Codespaces 開啟並自動安裝依賴與建置。

## Agent Skill

內建 [skills/zipcode-tw/SKILL.md](skills/zipcode-tw/SKILL.md)，可供 AI Agent 直接呼叫本工具查詢台灣郵遞區號與雙向轉換中英文地址。

## MCP Pages（WebMCP）

本網站於 `docs/mcp.html` 提供合規的 MCP Pages 端點（已透過 `ai-proxy doctor --dir docs` 驗證），註冊 `lookup_taiwan_address` 與 `batch_lookup_taiwan_addresses` 兩項純離線唯讀工具：

```bash
npx ai-proxy add https://yongjhih.github.io/zipcode-tw/mcp.html
```

## Test Coverage（Covpages）

單元測試覆蓋率報告發布於 `/docs/covpages/`（線上位址：`https://yongjhih.github.io/zipcode-tw/covpages/`）。
