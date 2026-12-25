(function () {
  const HISTORY_KEY = "photoregistry_records_v1";
  const THEME_KEY = "photoregistry_theme_v1";

  const state = {
    config: null,
    rpcUrl: "http://127.0.0.1:8545",
    walletMode: null, // "metamask" | "local" | null
    provider: null,
    signer: null,
    account: null,
    simulateReject: false,
    stream: null,
    capturedBlob: null,
    capturedUrl: null,
    capturedHash: null,
    capturedFilename: null,
    lastProof: null,
    verifyFile: null,
    lastModalOpener: null
  };

  const el = {
    globalAlert: document.getElementById("global-alert"),
    navButtons: document.querySelectorAll("[data-tab]"),
    jumpButtons: document.querySelectorAll("[data-jump-tab]"),
    panels: {
      camera: document.getElementById("panel-camera"),
      verify: document.getElementById("panel-verify"),
      history: document.getElementById("panel-history"),
      scope: document.getElementById("panel-scope")
    },
    themeToggle: document.getElementById("btn-theme-toggle"),
    walletDot: document.getElementById("wallet-dot"),
    walletLabel: document.getElementById("wallet-label"),
    walletModal: document.getElementById("wallet-modal"),
    btnWalletModal: document.getElementById("btn-wallet-modal"),
    btnCloseModal: document.getElementById("btn-close-wallet-modal"),
    btnConnectMetaMask: document.getElementById("btn-connect-metamask"),
    btnConnectLocal: document.getElementById("btn-connect-local"),
    btnDisconnectWallet: document.getElementById("btn-disconnect-wallet"),
    rpcUrlInput: document.getElementById("rpc-url-input"),
    localAccountSelect: document.getElementById("local-account-select"),
    chkSimulateReject: document.getElementById("chk-simulate-reject"),
    modalStatus: document.getElementById("modal-status"),

    video: document.getElementById("camera-video"),
    canvas: document.getElementById("camera-canvas"),
    preview: document.getElementById("captured-preview"),
    camEmpty: document.getElementById("camera-empty"),
    camLoading: document.getElementById("camera-loading"),
    camError: document.getElementById("camera-error"),
    camErrorDetail: document.getElementById("camera-error-detail"),
    btnStartCam: document.getElementById("btn-start-camera"),
    btnStopCam: document.getElementById("btn-stop-camera"),
    btnRetryCam: document.getElementById("btn-retry-camera"),
    btnCapture: document.getElementById("btn-capture"),
    btnRetake: document.getElementById("btn-retake"),

    evEmpty: document.getElementById("evidence-empty"),
    evReady: document.getElementById("evidence-ready"),
    capFilename: document.getElementById("cap-filename"),
    capSize: document.getElementById("cap-size"),
    capHash: document.getElementById("cap-hash"),
    capNote: document.getElementById("cap-note"),
    btnCopyHash: document.getElementById("btn-copy-hash"),
    btnRegister: document.getElementById("btn-register-chain"),
    btnDownloadPhoto: document.getElementById("btn-download-photo"),
    btnDownloadProof: document.getElementById("btn-download-proof"),
    txLoading: document.getElementById("tx-loading"),
    txLoadingDetail: document.getElementById("tx-loading-detail"),
    txError: document.getElementById("tx-error"),
    txErrorDetail: document.getElementById("tx-error-detail"),
    txSuccess: document.getElementById("tx-success"),
    recTx: document.getElementById("rec-tx"),
    recBlock: document.getElementById("rec-block"),
    recCreator: document.getElementById("rec-creator"),
    recTime: document.getElementById("rec-time"),

    verifyDropzone: document.getElementById("verify-dropzone"),
    verifyFileInput: document.getElementById("verify-file-input"),
    verifyFileLabel: document.getElementById("verify-file-label"),
    verifySelectedFile: document.getElementById("verify-selected-file"),
    verifyRefTx: document.getElementById("verify-ref-tx"),
    btnRunVerify: document.getElementById("btn-run-verify"),
    btnResetVerify: document.getElementById("btn-reset-verify"),
    btnRetryVerify: document.getElementById("btn-retry-verify"),
    verifyEmpty: document.getElementById("verify-empty"),
    verifyLoading: document.getElementById("verify-loading"),
    verifyResult: document.getElementById("verify-result"),
    verifyStamp: document.getElementById("verify-stamp"),
    verifyResultTitle: document.getElementById("verify-result-title"),
    verifyResultSummary: document.getElementById("verify-result-summary"),
    verFilename: document.getElementById("ver-filename"),
    verHash: document.getElementById("ver-hash"),
    verContract: document.getElementById("ver-contract"),
    verRowCreator: document.getElementById("ver-row-creator"),
    verCreator: document.getElementById("ver-creator"),
    verRowTime: document.getElementById("ver-row-time"),
    verTime: document.getElementById("ver-time"),
    verRowRefTx: document.getElementById("ver-row-reftx"),
    verRefTxStatus: document.getElementById("ver-reftx-status"),
    verifyRetryWrap: document.getElementById("verify-retry-wrap"),

    contractTotalCount: document.getElementById("contract-total-count"),
    revokeForm: document.getElementById("revoke-form"),
    revokeHashInput: document.getElementById("revoke-hash-input"),
    btnSubmitRevoke: document.getElementById("btn-submit-revoke"),
    revokeLoading: document.getElementById("revoke-loading"),
    revokeError: document.getElementById("revoke-error"),
    revokeErrorDetail: document.getElementById("revoke-error-detail"),
    revokeSuccess: document.getElementById("revoke-success"),
    revokeSuccessDetail: document.getElementById("revoke-success-detail"),
    btnRefreshHistory: document.getElementById("btn-refresh-history"),
    historyEmpty: document.getElementById("history-empty"),
    historyList: document.getElementById("history-list"),

    infoName: document.getElementById("info-name"),
    infoAddress: document.getElementById("info-address"),
    infoNetwork: document.getElementById("info-network"),
    infoRpc: document.getElementById("info-rpc"),
    infoDeployer: document.getElementById("info-deployer")
  };

  function shortAddr(addr) {
    if (!addr || addr.length < 12) return addr || "-";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  function formatTimestamp(unixSeconds) {
    const ms = Number(unixSeconds) * 1000;
    if (!ms) return "-";
    return new Date(ms).toLocaleString("id-ID", {
      dateStyle: "medium",
      timeStyle: "medium"
    });
  }

  function showGlobalAlert(message) {
    el.globalAlert.textContent = message;
    el.globalAlert.hidden = false;
  }

  function hideGlobalAlert() {
    el.globalAlert.hidden = true;
  }

  async function sha256FromBlob(blob) {
    const buffer = await blob.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return "0x" + hex;
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === "dark" ? "dark" : "light");
  }

  function applyTheme(mode) {
    const isDark = mode === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    el.themeToggle.textContent = isDark ? "Mode Terang" : "Mode Gelap";
    el.themeToggle.setAttribute("aria-pressed", String(isDark));
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  }

  function switchTab(tabName) {
    Object.entries(el.panels).forEach(([name, panel]) => {
      panel.hidden = name !== tabName;
      panel.classList.toggle("is-active", name === tabName);
    });

    el.navButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("is-active", active);
      if (active) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    if (tabName === "history") {
      refreshContractSummary();
      renderHistory();
    }
    if (tabName === "scope") {
      renderContractInfo();
    }
  }

  async function loadContractConfig() {
    try {
      const res = await fetch("/contract-config.json", { cache: "no-store" });
      if (!res.ok) throw new Error("Konfigurasi kontrak belum tersedia.");
      state.config = await res.json();
      renderContractInfo();
      refreshContractSummary();
    } catch (err) {
      showGlobalAlert(
        "Konfigurasi kontrak (/contract-config.json) belum ditemukan. Jalankan node Hardhat dan npm run deploy:local terlebih dahulu."
      );
    }
  }

  function renderContractInfo() {
    if (!state.config) return;
    el.infoName.textContent = state.config.contractName || "PhotoRegistry";
    el.infoAddress.textContent = state.config.address || "-";
    el.infoNetwork.textContent = `${state.config.networkName || "localhost"} (Chain ID ${state.config.chainId || 31337})`;
    el.infoRpc.textContent = state.rpcUrl;
    el.infoDeployer.textContent = state.config.deployer || "-";
  }

  function getReadProvider() {
    if (state.walletMode === "metamask" && state.provider) {
      return state.provider;
    }
    // Avoid infinite retry loops when testing unreachable RPC endpoints (Scenario 9).
    return new ethers.JsonRpcProvider(state.rpcUrl, undefined, { staticNetwork: true });
  }

  function getReadContract() {
    if (!state.config || !state.config.address) {
      throw new Error("Alamat kontrak PhotoRegistry belum dimuat.");
    }
    return new ethers.Contract(state.config.address, state.config.abi, getReadProvider());
  }

  function getWriteContract() {
    if (!state.config || !state.config.address) {
      throw new Error("Alamat kontrak PhotoRegistry belum dimuat.");
    }
    if (!state.signer) {
      throw new Error("Dompet belum terhubung. Klik Hubungkan Dompet terlebih dahulu.");
    }
    return new ethers.Contract(state.config.address, state.config.abi, state.signer);
  }

  function extractRevertData(err) {
    const candidates = [
      err?.data,
      err?.error?.data,
      err?.info?.error?.data,
      err?.info?.error?.data?.data
    ];
    for (const c of candidates) {
      if (typeof c === "string" && c.startsWith("0x") && c.length >= 10) {
        return c;
      }
    }
    return null;
  }

  function parseContractError(err) {
    if (!err) return "Terjadi kesalahan tidak dikenal.";
    if (err.code === "ACTION_REJECTED" || err.code === 4001) {
      return "Transaksi dibatalkan oleh pengguna di dompet. Foto asli tetap dapat diunduh tanpa bukti on-chain.";
    }

    let decodedName = "";
    const revertData = extractRevertData(err);
    if (revertData && state.config?.abi) {
      try {
        const iface = new ethers.Interface(state.config.abi);
        const parsed = iface.parseError(revertData);
        if (parsed?.name) decodedName = parsed.name;
      } catch (_) {}
    }

    const raw = `${decodedName} ${err.shortMessage || ""} ${err.reason || ""} ${err.message || ""}`;
    if (raw.includes("PhotoAlreadyRegistered")) {
      return "Hash foto ini sudah pernah terdaftar sebelumnya (termasuk jika sudah dicabut) dan tidak dapat didaftarkan ulang.";
    }
    if (raw.includes("UnauthorizedRevoker")) {
      return "Akses ditolak kontrak: hanya dompet pendaftar asli yang berhak mencabut catatan ini.";
    }
    if (raw.includes("PhotoNotFound")) {
      return "Hash foto tidak ditemukan pada kontrak sehingga tidak dapat dicabut.";
    }
    if (raw.includes("PhotoAlreadyRevoked")) {
      return "Catatan untuk hash foto ini sudah berstatus dicabut.";
    }
    if (raw.includes("EmptyPhotoHash")) {
      return "Hash foto tidak boleh kosong (bytes32(0)).";
    }
    return err.shortMessage || err.message || "Gagal memproses permintaan ke jaringan Ethereum.";
  }

  function updateWalletBadge() {
    if (state.account) {
      el.walletDot.classList.remove("is-offline");
      el.walletDot.classList.add("is-online");
      const modeTag = state.walletMode === "metamask" ? "MetaMask" : "Hardhat";
      el.walletLabel.textContent = `${modeTag} · ${shortAddr(state.account)}`;
      el.btnDisconnectWallet.hidden = false;
    } else {
      el.walletDot.classList.remove("is-online");
      el.walletDot.classList.add("is-offline");
      el.walletLabel.textContent = "Hubungkan Dompet";
      el.btnDisconnectWallet.hidden = true;
    }
  }

  function openWalletModal() {
    state.lastModalOpener = document.activeElement;
    el.modalStatus.hidden = true;
    el.rpcUrlInput.value = state.rpcUrl;
    el.chkSimulateReject.checked = state.simulateReject;
    el.walletModal.hidden = false;
    el.btnCloseModal.focus();
  }

  function closeWalletModal() {
    el.walletModal.hidden = true;
    if (state.lastModalOpener && typeof state.lastModalOpener.focus === "function") {
      state.lastModalOpener.focus();
    }
  }

  function showModalError(msg) {
    el.modalStatus.textContent = msg;
    el.modalStatus.hidden = false;
  }

  async function connectMetaMask() {
    el.modalStatus.hidden = true;
    if (!window.ethereum) {
      showModalError(
        "Ekstensi MetaMask tidak terdeteksi di peramban ini. Pasang MetaMask atau gunakan opsi Node Hardhat Lokal di bawah."
      );
      return;
    }
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const network = await provider.getNetwork();

      if (state.config && Number(network.chainId) !== Number(state.config.chainId)) {
        showModalError(
          `Jaringan MetaMask (Chain ID ${network.chainId}) berbeda dari kontrak (${state.config.chainId}). Pindahkan jaringan di MetaMask.`
        );
        return;
      }

      state.walletMode = "metamask";
      state.provider = provider;
      state.signer = signer;
      state.account = address;
      state.simulateReject = false;
      updateWalletBadge();
      hideGlobalAlert();
      closeWalletModal();
      refreshContractSummary();
    } catch (err) {
      showModalError(parseContractError(err));
    }
  }

  async function connectLocalHardhat() {
    el.modalStatus.hidden = true;
    const rpc = el.rpcUrlInput.value.trim() || "http://127.0.0.1:8545";
    const accountIndex = Number(el.localAccountSelect.value || 0);
    state.rpcUrl = rpc;
    state.simulateReject = el.chkSimulateReject.checked;
    renderContractInfo();

    try {
      const provider = new ethers.JsonRpcProvider(rpc, undefined, { staticNetwork: true });
      const accounts = await provider.listAccounts();
      if (!accounts.length || !accounts[accountIndex]) {
        throw new Error("Akun uji tidak ditemukan pada node Hardhat.");
      }
      const signer = await provider.getSigner(accountIndex);
      const address = await signer.getAddress();

      state.walletMode = "local";
      state.provider = provider;
      state.signer = signer;
      state.account = address;
      updateWalletBadge();
      hideGlobalAlert();
      closeWalletModal();
      refreshContractSummary();
    } catch (err) {
      showModalError(
        `Tidak dapat terhubung ke node RPC (${rpc}). Pastikan 'npm run node' aktif. Detail: ${err.message}`
      );
    }
  }

  function disconnectWallet() {
    state.walletMode = null;
    state.provider = null;
    state.signer = null;
    state.account = null;
    state.simulateReject = false;
    updateWalletBadge();
    closeWalletModal();
  }

  async function startCamera() {
    stopCamera();
    el.camEmpty.hidden = true;
    el.camError.hidden = true;
    el.preview.hidden = true;
    el.camLoading.hidden = false;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.camLoading.hidden = true;
      el.camError.hidden = false;
      el.camErrorDetail.textContent =
        "Peramban tidak mendukung API getUserMedia() atau halaman tidak dibuka di localhost/HTTPS.";
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false
      });
      state.stream = stream;
      el.video.srcObject = stream;
      await el.video.play();

      el.camLoading.hidden = true;
      el.video.hidden = false;
      el.btnStartCam.hidden = true;
      el.btnStopCam.hidden = false;
      el.btnCapture.disabled = false;
      el.btnRetake.hidden = true;
    } catch (err) {
      el.camLoading.hidden = true;
      el.camError.hidden = false;
      el.camErrorDetail.textContent =
        `Izin kamera ditolak atau perangkat kamera tidak tersedia (${err.name}: ${err.message}).`;
    }
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    el.video.srcObject = null;
    el.video.hidden = true;
    el.btnStartCam.hidden = false;
    el.btnStopCam.hidden = true;
    el.btnCapture.disabled = true;
    if (el.preview.hidden) {
      el.camEmpty.hidden = false;
    }
  }

  async function capturePhoto() {
    if (!state.stream || !el.video.videoWidth) return;

    const width = el.video.videoWidth;
    const height = el.video.videoHeight;
    el.canvas.width = width;
    el.canvas.height = height;
    const ctx = el.canvas.getContext("2d");
    ctx.drawImage(el.video, 0, 0, width, height);

    // Hash the exact PNG Blob produced here and reuse the same Blob for download without re-encoding.
    const blob = await new Promise((resolve) => el.canvas.toBlob(resolve, "image/png"));
    if (!blob) return;

    if (state.capturedUrl) URL.revokeObjectURL(state.capturedUrl);
    const objectUrl = URL.createObjectURL(blob);
    const photoHash = await sha256FromBlob(blob);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const filename = `photoregistry_${stamp}.png`;

    state.capturedBlob = blob;
    state.capturedUrl = objectUrl;
    state.capturedHash = photoHash;
    state.capturedFilename = filename;
    state.lastProof = null;

    el.video.hidden = true;
    el.preview.src = objectUrl;
    el.preview.hidden = false;
    el.btnCapture.disabled = true;
    el.btnRetake.hidden = false;

    el.capFilename.textContent = filename;
    el.capSize.textContent = `PNG (${width} x ${height} px, ${formatBytes(blob.size)})`;
    el.capHash.textContent = photoHash;

    el.evEmpty.hidden = true;
    el.evReady.hidden = false;
    el.txLoading.hidden = true;
    el.txError.hidden = true;
    el.txSuccess.hidden = true;
    el.btnDownloadProof.hidden = true;
  }

  function retakePhoto() {
    el.preview.hidden = true;
    el.btnRetake.hidden = true;
    if (state.stream) {
      el.video.hidden = false;
      el.btnCapture.disabled = false;
    } else {
      startCamera();
    }
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function registerCapturedPhoto() {
    if (!state.capturedHash) return;
    el.txError.hidden = true;
    el.txSuccess.hidden = true;
    el.btnDownloadProof.hidden = true;

    if (!state.signer) {
      openWalletModal();
      return;
    }

    if (state.walletMode === "local" && state.simulateReject) {
      el.txErrorDetail.textContent =
        "Transaksi dibatalkan oleh pengguna (simulasi tolak tanda tangan). Pencatatan belum berhasil, tetapi foto asli tetap dapat diunduh.";
      el.txError.hidden = false;
      return;
    }

    el.btnRegister.disabled = true;
    el.txLoadingDetail.textContent =
      state.walletMode === "metamask"
        ? "Menunggu persetujuan tanda tangan di jendela MetaMask..."
        : "Mengirim transaksi registerPhoto ke node Hardhat lokal...";
    el.txLoading.hidden = false;

    try {
      const contract = getWriteContract();
      const tx = await contract.registerPhoto(state.capturedHash);
      el.txLoadingDetail.textContent = `Transaksi terkirim (${shortAddr(tx.hash)}). Menunggu konfirmasi blok...`;
      const receipt = await tx.wait();
      const block = await state.provider.getBlock(receipt.blockNumber);
      const network = await state.provider.getNetwork();

      const proof = {
        app: "PhotoRegistry ITTS",
        filename: state.capturedFilename,
        photoHash: state.capturedHash,
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        blockTimestamp: Number(block.timestamp),
        chainId: Number(network.chainId),
        contractAddress: state.config.address,
        creator: state.account,
        localNote: el.capNote.value.trim(),
        savedAt: new Date().toISOString()
      };
      state.lastProof = proof;
      saveHistoryRecord(proof);

      el.txLoading.hidden = true;
      el.recTx.textContent = proof.txHash;
      el.recBlock.textContent = String(proof.blockNumber);
      el.recCreator.textContent = proof.creator;
      el.recTime.textContent = formatTimestamp(proof.blockTimestamp);
      el.txSuccess.hidden = false;
      el.btnDownloadProof.hidden = false;
      refreshContractSummary();
    } catch (err) {
      el.txLoading.hidden = true;
      el.txErrorDetail.textContent = parseContractError(err);
      el.txError.hidden = false;
    } finally {
      el.btnRegister.disabled = false;
    }
  }

  function handleSelectedVerifyFile(file) {
    if (!file) return;
    state.verifyFile = file;
    el.verifySelectedFile.textContent = `${file.name} (${formatBytes(file.size)})`;
    el.verifySelectedFile.hidden = false;
    el.btnRunVerify.disabled = false;
    el.verifyEmpty.hidden = true;
    el.verifyResult.hidden = true;
  }

  async function runVerification() {
    if (!state.verifyFile) return;

    el.verifyEmpty.hidden = true;
    el.verifyResult.hidden = true;
    el.verifyLoading.hidden = false;
    el.verifyRetryWrap.hidden = true;
    el.btnRunVerify.disabled = true;

    let localHash = "";
    try {
      localHash = await sha256FromBlob(state.verifyFile);
    } catch (err) {
      el.verifyLoading.hidden = true;
      el.btnRunVerify.disabled = false;
      renderVerifyResult("error", "Gagal membaca berkas lokal", err.message, localHash);
      return;
    }

    try {
      const contract = getReadContract();
      const [exists, creator, timestamp, revoked] = await contract.verifyPhoto(localHash);

      let refTxNote = null;
      const refTxHash = el.verifyRefTx.value.trim();
      if (refTxHash) {
        refTxNote = await checkReferenceTransaction(contract, refTxHash, localHash);
      }

      el.verifyLoading.hidden = true;
      if (exists && !revoked) {
        renderVerifyResult(
          "valid",
          "Terdaftar dan aktif",
          "Hash SHA-256 berkas ini cocok dengan catatan aktif pada kontrak PhotoRegistry.",
          localHash,
          { creator, timestamp, refTxNote }
        );
      } else if (exists && revoked) {
        renderVerifyResult(
          "warn",
          "Terdaftar dan dicabut",
          "Hash berkas cocok, tetapi dompet pendaftar telah mencabut catatannya. Riwayat transaksi tetap tersimpan di blockchain.",
          localHash,
          { creator, timestamp, refTxNote }
        );
      } else {
        renderVerifyResult(
          "notfound",
          "Hash tidak ditemukan",
          "Kontrak yang diperiksa tidak memiliki catatan untuk hash ini. Berkas mungkin belum pernah didaftarkan atau isinya sudah berubah.",
          localHash,
          { refTxNote }
        );
      }
    } catch (err) {
      el.verifyLoading.hidden = true;
      renderVerifyResult(
        "failed",
        "Pemeriksaan gagal",
        `Aplikasi tidak berhasil membaca kontrak (${err.shortMessage || err.message}). Periksa koneksi jaringan atau node RPC sebelum mencoba lagi. Tidak ada kesimpulan yang diambil terhadap berkas.`,
        localHash
      );
    } finally {
      el.btnRunVerify.disabled = false;
    }
  }

  async function checkReferenceTransaction(contract, txHash, expectedHash) {
    const provider = getReadProvider();
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return "Transaksi acuan tidak ditemukan pada jaringan aktif.";
    }
    for (const log of receipt.logs) {
      try {
        const parsed = contract.interface.parseLog(log);
        if (parsed && parsed.name === "PhotoRegistered") {
          const eventHash = parsed.args.photoHash.toLowerCase();
          if (eventHash === expectedHash.toLowerCase()) {
            return `Cocok dengan peristiwa PhotoRegistered pada blok #${receipt.blockNumber}.`;
          }
          return `Hash berkas berbeda dengan hash pada transaksi acuan (${shortAddr(eventHash)}).`;
        }
      } catch (_) {
        // Ignore unrelated log entries in the receipt.
      }
    }
    return "Transaksi ditemukan, tetapi tidak memuat peristiwa PhotoRegistered.";
  }

  function renderVerifyResult(kind, title, summary, localHash, details = {}) {
    el.verifyResult.className = "result-card";
    el.verifyStamp.className = "status-stamp";

    if (kind === "valid") {
      el.verifyResult.classList.add("state-valid");
      el.verifyStamp.classList.add("is-valid");
      el.verifyStamp.textContent = "TERDAFTAR · AKTIF";
    } else if (kind === "warn") {
      el.verifyResult.classList.add("state-warn");
      el.verifyStamp.classList.add("is-warn");
      el.verifyStamp.textContent = "TERDAFTAR · DICABUT";
    } else if (kind === "notfound") {
      el.verifyResult.classList.add("state-error");
      el.verifyStamp.classList.add("is-error");
      el.verifyStamp.textContent = "HASH TIDAK DITEMUKAN";
    } else {
      el.verifyResult.classList.add("state-error");
      el.verifyStamp.classList.add("is-error");
      el.verifyStamp.textContent = "PEMERIKSAAN GAGAL";
      el.verifyRetryWrap.hidden = false;
    }

    el.verifyResultTitle.textContent = title;
    el.verifyResultSummary.textContent = summary;
    el.verFilename.textContent = state.verifyFile ? state.verifyFile.name : "-";
    el.verHash.textContent = localHash || "-";
    el.verContract.textContent = state.config ? state.config.address : "-";

    if (details.creator && details.creator !== ethers.ZeroAddress) {
      el.verCreator.textContent = details.creator;
      el.verRowCreator.hidden = false;
      el.verTime.textContent = formatTimestamp(details.timestamp);
      el.verRowTime.hidden = false;
    } else {
      el.verRowCreator.hidden = true;
      el.verRowTime.hidden = true;
    }

    if (details.refTxNote) {
      el.verRefTxStatus.textContent = details.refTxNote;
      el.verRowRefTx.hidden = false;
    } else {
      el.verRowRefTx.hidden = true;
    }

    el.verifyResult.hidden = false;
  }

  function resetVerification() {
    state.verifyFile = null;
    el.verifyFileInput.value = "";
    el.verifyRefTx.value = "";
    el.verifySelectedFile.hidden = true;
    el.btnRunVerify.disabled = true;
    el.verifyResult.hidden = true;
    el.verifyLoading.hidden = true;
    el.verifyEmpty.hidden = false;
  }

  function loadHistoryRecords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistoryRecord(record) {
    const items = loadHistoryRecords();
    items.unshift(record);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 30)));
  }

  async function refreshContractSummary() {
    if (!state.config) {
      el.contractTotalCount.textContent = "-";
      return;
    }
    try {
      const contract = getReadContract();
      const total = await contract.totalRegistered();
      el.contractTotalCount.textContent = `${total.toString()} foto`;
    } catch (_) {
      el.contractTotalCount.textContent = "Node tidak terjangkau";
    }
  }

  async function renderHistory() {
    const items = loadHistoryRecords();
    if (!items.length) {
      el.historyEmpty.hidden = false;
      el.historyList.hidden = true;
      return;
    }

    el.historyEmpty.hidden = true;
    el.historyList.hidden = false;
    el.historyList.innerHTML = "";

    let contract = null;
    try {
      contract = getReadContract();
    } catch (_) {
      contract = null;
    }

    for (const item of items) {
      let badgeClass = "is-info";
      let badgeText = "BELUM DISINKRONKAN";

      if (contract) {
        try {
          const [exists, , , revoked] = await contract.verifyPhoto(item.photoHash);
          if (exists && !revoked) {
            badgeClass = "is-valid";
            badgeText = "TERDAFTAR · AKTIF";
          } else if (exists && revoked) {
            badgeClass = "is-warn";
            badgeText = "TERDAFTAR · DICABUT";
          } else {
            badgeClass = "is-error";
            badgeText = "TIDAK DITEMUKAN";
          }
        } catch (_) {
          badgeClass = "is-error";
          badgeText = "GAGAL PERIKSA";
        }
      }

      const card = document.createElement("div");
      card.className = "history-item";
      card.innerHTML = `
        <div class="history-item-top">
          <strong class="mono-val"></strong>
          <span class="status-stamp ${badgeClass}">${badgeText}</span>
        </div>
        <div class="mono-val"></div>
        <div class="option-desc"></div>
        <div class="history-item-actions">
          <button type="button" class="btn btn-small btn-outline" data-copy-item="${item.photoHash}">Salin Hash</button>
          <button type="button" class="btn btn-small btn-danger" data-fill-revoke="${item.photoHash}">Isi Form Cabut</button>
        </div>
      `;
      card.querySelector(".history-item-top strong").textContent = item.filename;
      card.children[1].textContent = item.photoHash;
      card.children[2].textContent = `Blok #${item.blockNumber} · Dompet ${shortAddr(item.creator)}${item.localNote ? " · " + item.localNote : ""}`;
      el.historyList.appendChild(card);
    }
  }

  async function submitRevoke(event) {
    event.preventDefault();
    const targetHash = el.revokeHashInput.value.trim();
    el.revokeError.hidden = true;
    el.revokeSuccess.hidden = true;

    if (!/^0x[0-9a-fA-F]{64}$/.test(targetHash)) {
      el.revokeErrorDetail.textContent = "Format hash harus 64 karakter heksadesimal diawali 0x (bytes32).";
      el.revokeError.hidden = false;
      return;
    }
    if (!state.signer) {
      openWalletModal();
      return;
    }

    el.btnSubmitRevoke.disabled = true;
    el.revokeLoading.hidden = false;
    try {
      const contract = getWriteContract();
      const tx = await contract.revokePhoto(targetHash);
      const receipt = await tx.wait();

      el.revokeLoading.hidden = true;
      el.revokeSuccessDetail.textContent = `Catatan berhasil dicabut pada blok #${receipt.blockNumber} (Tx ${shortAddr(receipt.hash)}).`;
      el.revokeSuccess.hidden = false;
      renderHistory();
    } catch (err) {
      el.revokeLoading.hidden = true;
      el.revokeErrorDetail.textContent = parseContractError(err);
      el.revokeError.hidden = false;
    } finally {
      el.btnSubmitRevoke.disabled = false;
    }
  }

  function bindEvents() {
    el.navButtons.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    el.jumpButtons.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.jumpTab));
    });

    el.themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    el.btnWalletModal.addEventListener("click", openWalletModal);
    el.btnCloseModal.addEventListener("click", closeWalletModal);
    el.walletModal.addEventListener("click", (e) => {
      if (e.target === el.walletModal) closeWalletModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.walletModal.hidden) {
        closeWalletModal();
      }
    });

    el.btnConnectMetaMask.addEventListener("click", connectMetaMask);
    el.btnConnectLocal.addEventListener("click", connectLocalHardhat);
    el.btnDisconnectWallet.addEventListener("click", disconnectWallet);

    el.btnStartCam.addEventListener("click", startCamera);
    el.btnStopCam.addEventListener("click", stopCamera);
    el.btnRetryCam.addEventListener("click", startCamera);
    el.btnCapture.addEventListener("click", capturePhoto);
    el.btnRetake.addEventListener("click", retakePhoto);

    el.btnCopyHash.addEventListener("click", async () => {
      if (!state.capturedHash) return;
      try {
        await navigator.clipboard.writeText(state.capturedHash);
        el.btnCopyHash.textContent = "Hash Disalin";
        setTimeout(() => { el.btnCopyHash.textContent = "Salin Hash"; }, 1800);
      } catch (_) {
        showGlobalAlert("Gagal menyalin otomatis. Anda dapat menyalin hash langsung dari kotak kode.");
      }
    });

    el.btnRegister.addEventListener("click", registerCapturedPhoto);
    el.btnDownloadPhoto.addEventListener("click", () => {
      if (state.capturedBlob) triggerDownload(state.capturedBlob, state.capturedFilename);
    });
    el.btnDownloadProof.addEventListener("click", () => {
      if (!state.lastProof) return;
      const proofBlob = new Blob([JSON.stringify(state.lastProof, null, 2)], { type: "application/json" });
      triggerDownload(proofBlob, state.capturedFilename.replace(/\.png$/, "_bukti.json"));
    });

    el.verifyFileInput.addEventListener("change", (e) => {
      handleSelectedVerifyFile(e.target.files[0]);
    });
    el.verifyFileLabel.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        el.verifyFileInput.click();
      }
    });
    el.verifyDropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.verifyDropzone.classList.add("is-dragover");
    });
    el.verifyDropzone.addEventListener("dragleave", () => {
      el.verifyDropzone.classList.remove("is-dragover");
    });
    el.verifyDropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      el.verifyDropzone.classList.remove("is-dragover");
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleSelectedVerifyFile(e.dataTransfer.files[0]);
      }
    });

    el.btnRunVerify.addEventListener("click", runVerification);
    el.btnResetVerify.addEventListener("click", resetVerification);
    el.btnRetryVerify.addEventListener("click", runVerification);

    el.revokeForm.addEventListener("submit", submitRevoke);
    el.btnRefreshHistory.addEventListener("click", () => {
      refreshContractSummary();
      renderHistory();
    });
    el.historyList.addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-item]");
      if (copyBtn) {
        try {
          await navigator.clipboard.writeText(copyBtn.dataset.copyItem);
          copyBtn.textContent = "Disalin";
          setTimeout(() => { copyBtn.textContent = "Salin Hash"; }, 1500);
        } catch (_) {}
      }
      const revokeBtn = e.target.closest("[data-fill-revoke]");
      if (revokeBtn) {
        el.revokeHashInput.value = revokeBtn.dataset.fillRevoke;
        el.revokeHashInput.focus();
      }
    });
  }

  initTheme();
  bindEvents();
  updateWalletBadge();
  loadContractConfig();
})();
