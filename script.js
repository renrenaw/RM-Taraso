"use strict";

const cartStorageKey = "taraso-minang-cart";
const cart = loadCart();
const cartList = document.querySelector("#daftarKeranjang");
const emptyCartMessage = document.querySelector("#keranjangKosong");
const cartCount = document.querySelector("#jumlahKeranjang");
const cartTotal = document.querySelector("#totalKeranjang");
const clearCartButton = document.querySelector("#kosongkanKeranjang");
const searchInput = document.querySelector("#cariMenu");
const searchStatus = document.querySelector("#hasilPencarian");
const menuSection = document.querySelector("#Menu");
const orderForm = document.querySelector("#formPesanan");
const validationMessage = document.querySelector("#pesanValidasi");
const deliveryMethod = document.querySelector("#metodePengantaran");
const deliveryAddressGroup = document.querySelector("#alamatPengirimanGroup");
const deliveryAddress = document.querySelector("#alamatPengiriman");
const receiptSection = document.querySelector("#struk");
const receiptNumber = document.querySelector("#nomorStruk");
const receiptTime = document.querySelector("#waktuStruk");
const receiptItems = document.querySelector("#rincianItemStruk");
const receiptTotal = document.querySelector("#totalStruk");
const receiptCustomer = document.querySelector("#dataPemesanStruk");
const receiptNote = document.querySelector("#catatanStruk");
const receiptStatus = document.querySelector("#statusStruk");
const savePngButton = document.querySelector("#simpanStrukPng");
const printReceiptButton = document.querySelector("#cetakStruk");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector("#navLinks");
let latestReceipt = null;

function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(cartStorageKey) || "{}");
    if (
      savedCart === null ||
      typeof savedCart !== "object" ||
      Array.isArray(savedCart)
    ) {
      throw new Error("Format keranjang tidak valid.");
    }

    return Object.fromEntries(
      Object.entries(savedCart).filter(
        ([, item]) =>
          item &&
          typeof item.name === "string" &&
          Number.isInteger(item.price) &&
          item.price > 0 &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0,
      ),
    );
  } catch (error) {
    console.warn("Keranjang tersimpan tidak dapat dibaca.", error);
    return {};
  }
}

function saveCart() {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  } catch (error) {
    console.error("Keranjang tidak dapat disimpan di browser.", error);
  }
}

function renderCart() {
  if (cartList) cartList.replaceChildren();
  let totalItems = 0;
  let totalPrice = 0;

  Object.values(cart).forEach((item) => {
    totalItems += item.quantity;
    totalPrice += item.price * item.quantity;

    if (!cartList) return;

    const row = document.createElement("div");
    row.className = "item-keranjang";

    const details = document.createElement("p");
    details.textContent = `${item.name} — ${formatRupiah(item.price * item.quantity)}`;

    const controls = document.createElement("div");
    controls.className = "kontrol-jumlah";

    const decreaseButton = createQuantityButton("Kurangi", "-", item.name);
    const quantity = document.createElement("span");
    quantity.textContent = item.quantity;
    const increaseButton = createQuantityButton("Tambah", "+", item.name);

    controls.append(decreaseButton, quantity, increaseButton);
    row.append(details, controls);
    cartList.append(row);
  });

  if (emptyCartMessage) emptyCartMessage.hidden = totalItems > 0;
  if (clearCartButton) clearCartButton.disabled = totalItems === 0;
  if (cartCount) cartCount.textContent = totalItems;
  if (cartTotal) cartTotal.textContent = formatRupiah(totalPrice);
  renderMenuQuantities();
  saveCart();
}

function renderMenuQuantities() {
  document.querySelectorAll("#Menu article").forEach((article) => {
    const name = article.querySelector("h3").textContent.trim();
    const quantity = cart[name] ? cart[name].quantity : 0;
    const quantityLabel = article.querySelector(".menu-quantity");
    const decreaseButton = article.querySelector('[data-action="decrease"]');

    quantityLabel.textContent = quantity;
    decreaseButton.disabled = quantity === 0;
  });
}

function createQuantityButton(action, label, itemName) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-label", `${action} ${itemName}`);
  button.dataset.action = action === "Tambah" ? "increase" : "decrease";
  button.dataset.item = itemName;
  return button;
}

function addItemToCart(article) {
  const name = article.querySelector("h3").textContent.trim();
  const priceText = article.querySelector("p:nth-of-type(2)").textContent;
  const price = Number(priceText.replace(/\D/g, ""));

  if (!name || !Number.isSafeInteger(price) || price <= 0) {
    console.error("Data menu tidak valid:", name, priceText);
    return;
  }

  if (cart[name]) {
    cart[name].quantity += 1;
  } else {
    cart[name] = { name, price, quantity: 1 };
  }

  renderCart();
}

function changeItemQuantity(name, adjustment) {
  const item = cart[name];
  if (!item) return;

  item.quantity += adjustment;
  if (item.quantity <= 0) {
    delete cart[name];
  }

  renderCart();
}

function filterMenu() {
  const query = searchInput.value.trim().toLocaleLowerCase("id-ID");
  const menuItems = document.querySelectorAll("#Menu article");
  let visibleItems = 0;

  menuItems.forEach((article) => {
    const searchableText = article.textContent
      .toLocaleLowerCase("id-ID")
      .replace(/\s+/g, " ");
    const matches = searchableText.includes(query);
    article.hidden = !matches;
    if (matches) visibleItems += 1;
  });

  searchStatus.textContent = !query
    ? ""
    : visibleItems > 0
      ? `${visibleItems} menu ditemukan.`
      : "Menu belum tersedia.";
}

function validateOrder() {
  const name = orderForm.elements.nama.value.trim();
  const phone = orderForm.elements.telepon.value.trim();
  const normalizedPhone = phone.replace(/[\s-]/g, "");
  const method = orderForm.elements.metode.value;
  const address = orderForm.elements.alamat.value.trim();

  if (Object.keys(cart).length === 0) {
    return "Keranjang masih kosong. Silakan pilih menu terlebih dahulu.";
  }
  if (name.length < 2) {
    return "Nama harus terdiri dari minimal 2 karakter.";
  }
  if (!/^\+?[\d]{10,13}$/.test(normalizedPhone)) {
    return "Masukkan nomor telepon yang valid (10–13 digit).";
  }
  if (method !== "antar" && method !== "ambil") {
    return "Pilih cara menerima pesanan.";
  }
  if (method === "antar" && address.length < 10) {
    return "Masukkan alamat pengantaran yang lengkap.";
  }

  return "";
}

function updateDeliveryFields() {
  if (!deliveryMethod || !deliveryAddressGroup || !deliveryAddress) return;

  const needsAddress = deliveryMethod.value === "antar";
  deliveryAddressGroup.hidden = !needsAddress;
  deliveryAddress.required = needsAddress;
  deliveryAddress.disabled = !needsAddress;
}

function createReceiptDataRow(label, value) {
  const row = document.createElement("div");
  row.className = "receipt-data-row";

  const rowLabel = document.createElement("strong");
  rowLabel.textContent = label;
  const rowValue = document.createElement("span");
  rowValue.textContent = value;

  row.append(rowLabel, rowValue);
  return row;
}

function renderReceipt(receipt) {
  receiptNumber.textContent = `Nomor pesanan: ${receipt.number}`;
  receiptTime.textContent = receipt.date;
  receiptItems.replaceChildren();

  receipt.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "receipt-item";

    const description = document.createElement("p");
    const itemName = document.createElement("strong");
    itemName.textContent = item.name;
    const itemQuantity = document.createElement("small");
    itemQuantity.textContent = `${item.quantity} × ${formatRupiah(item.price)}`;
    description.append(itemName, itemQuantity);

    const subtotal = document.createElement("strong");
    subtotal.textContent = formatRupiah(item.price * item.quantity);
    row.append(description, subtotal);
    receiptItems.append(row);
  });

  receiptTotal.textContent = formatRupiah(receipt.total);
  receiptCustomer.replaceChildren(
    createReceiptDataRow("Nama", receipt.name),
    createReceiptDataRow("Telepon", receipt.phone),
    createReceiptDataRow(
      "Cara menerima",
      receipt.method === "antar" ? "Diantar ke alamat" : "Ambil sendiri",
    ),
  );
  if (receipt.method === "antar") {
    receiptCustomer.append(createReceiptDataRow("Alamat", receipt.address));
  }

  receiptNote.hidden = !receipt.notes;
  receiptNote.textContent = receipt.notes ? `Catatan: ${receipt.notes}` : "";
  receiptSection.hidden = false;
  orderForm.hidden = true;
  receiptSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight) {
  let line = "";

  String(text)
    .split(/\s+/)
    .forEach((word) => {
      const nextLine = line ? `${line} ${word}` : word;
      if (line && context.measureText(nextLine).width > maxWidth) {
        context.fillText(line, x, y);
        y += lineHeight;
        line = word;
      } else {
        line = nextLine;
      }
    });

  if (line) {
    context.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function downloadReceiptPng() {
  if (!latestReceipt) return;

  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 2400;
  const context = canvas.getContext("2d");
  if (!context) {
    receiptStatus.textContent = "PNG tidak dapat dibuat di browser ini.";
    return;
  }

  context.fillStyle = "#fffdf9";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#304638";
  context.fillRect(0, 0, canvas.width, 190);
  context.textAlign = "center";
  context.fillStyle = "#ffffff";
  context.font = "700 30px Georgia, serif";
  context.fillText("TARASO MINANG", 450, 68);
  context.font = "24px Arial, sans-serif";
  context.fillText("STRUK PEMESANAN", 450, 112);
  context.font = "18px Arial, sans-serif";
  context.fillText(latestReceipt.number, 450, 150);

  let y = 235;
  const left = 60;
  const right = 840;
  const maxWidth = right - left;
  context.textAlign = "left";
  context.fillStyle = "#302922";
  context.font = "18px Arial, sans-serif";
  y = wrapCanvasText(context, latestReceipt.date, left, y, maxWidth, 28);
  y += 14;

  const drawField = (label, value) => {
    context.font = "700 18px Arial, sans-serif";
    y = wrapCanvasText(context, label, left, y, maxWidth, 27);
    context.font = "18px Arial, sans-serif";
    y = wrapCanvasText(context, value, left, y, maxWidth, 27);
    y += 8;
  };

  context.font = "700 22px Georgia, serif";
  y = wrapCanvasText(context, "Detail pesanan", left, y, maxWidth, 32);
  y += 8;
  latestReceipt.items.forEach((item) => {
    context.font = "700 18px Arial, sans-serif";
    y = wrapCanvasText(context, item.name, left, y, maxWidth - 220, 27);
    context.textAlign = "right";
    context.font = "700 18px Arial, sans-serif";
    context.fillText(formatRupiah(item.price * item.quantity), right, y - 27);
    context.textAlign = "left";
    context.font = "16px Arial, sans-serif";
    y = wrapCanvasText(
      context,
      `${item.quantity} × ${formatRupiah(item.price)}`,
      left,
      y,
      maxWidth,
      24,
    );
    y += 8;
  });

  context.strokeStyle = "#713c24";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(left, y);
  context.lineTo(right, y);
  context.stroke();
  y += 34;
  context.font = "700 22px Arial, sans-serif";
  context.fillText("Total", left, y);
  context.textAlign = "right";
  context.fillText(formatRupiah(latestReceipt.total), right, y);
  context.textAlign = "left";
  y += 48;

  context.font = "700 22px Georgia, serif";
  y = wrapCanvasText(context, "Data pemesan", left, y, maxWidth, 32);
  y += 6;
  drawField("Nama", latestReceipt.name);
  drawField("Telepon", latestReceipt.phone);
  drawField(
    "Cara menerima",
    latestReceipt.method === "antar" ? "Diantar ke alamat" : "Ambil sendiri",
  );
  if (latestReceipt.method === "antar") {
    drawField("Alamat", latestReceipt.address);
  }
  if (latestReceipt.notes) drawField("Catatan", latestReceipt.notes);

  context.textAlign = "center";
  context.font = "18px Arial, sans-serif";
  y = wrapCanvasText(
    context,
    "Terima kasih telah memesan di Taraso Minang.",
    450,
    y + 20,
    maxWidth,
    28,
  );

  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = canvas.width;
  finalCanvas.height = y + 30;
  const finalContext = finalCanvas.getContext("2d");
  if (!finalContext) {
    receiptStatus.textContent = "PNG tidak dapat dibuat di browser ini.";
    return;
  }
  finalContext.drawImage(canvas, 0, 0);

  receiptStatus.textContent = "Menyiapkan unduhan PNG...";
  finalCanvas.toBlob((blob) => {
    if (!blob) {
      receiptStatus.textContent = "Struk PNG gagal dibuat.";
      return;
    }

    const downloadUrl = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = downloadUrl;
    downloadLink.download = `struk-${latestReceipt.number}.png`;
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    receiptStatus.textContent = "Struk PNG berhasil diunduh.";
  }, "image/png");
}

function handleOrderSubmit(event) {
  event.preventDefault();
  validationMessage.className = "pesan-form";

  const errorMessage = validateOrder();
  if (errorMessage) {
    validationMessage.textContent = errorMessage;
    validationMessage.classList.add("error");
    return;
  }

  latestReceipt = {
    number: `TM-${Date.now()}`,
    date: new Intl.DateTimeFormat("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date()),
    name: orderForm.elements.nama.value.trim(),
    phone: orderForm.elements.telepon.value.trim(),
    method: orderForm.elements.metode.value,
    address: orderForm.elements.alamat.value.trim(),
    notes: orderForm.elements.catatan.value.trim(),
    items: Object.values(cart).map((item) => ({ ...item })),
    total: Object.values(cart).reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    ),
  };
  renderReceipt(latestReceipt);
  Object.keys(cart).forEach((name) => delete cart[name]);
  orderForm.reset();
  updateDeliveryFields();
  renderCart();
}

if (menuSection) {
  menuSection.addEventListener("click", (event) => {
    const button = event.target.closest(
      ".menu-order-controls button[data-action]",
    );
    if (!button) return;

    const article = button.closest("article");
    const name = article.querySelector("h3").textContent.trim();

    if (button.dataset.action === "increase") {
      addItemToCart(article);
    } else {
      changeItemQuantity(name, -1);
    }
  });
}

if (cartList) {
  cartList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const adjustment = button.dataset.action === "increase" ? 1 : -1;
    changeItemQuantity(button.dataset.item, adjustment);
  });
}

if (clearCartButton) {
  clearCartButton.addEventListener("click", () => {
    Object.keys(cart).forEach((name) => delete cart[name]);
    validationMessage.textContent = "";
    validationMessage.className = "pesan-form";
    renderCart();
  });
}

if (searchInput) searchInput.addEventListener("input", filterMenu);
if (orderForm) orderForm.addEventListener("submit", handleOrderSubmit);
if (deliveryMethod) {
  deliveryMethod.addEventListener("change", updateDeliveryFields);
  updateDeliveryFields();
}
if (savePngButton) savePngButton.addEventListener("click", downloadReceiptPng);
if (printReceiptButton) {
  printReceiptButton.addEventListener("click", () => {
    if (!latestReceipt) return;
    document.body.classList.add("receipt-printing");
    window.print();
  });
  window.addEventListener("afterprint", () => {
    document.body.classList.remove("receipt-printing");
  });
}

if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute(
      "aria-label",
      isOpen ? "Tutup navigasi" : "Buka navigasi",
    );
  });

  navLinks.addEventListener("click", (event) => {
    if (!event.target.closest("a")) return;
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Buka navigasi");
  });
}

renderCart();
if (searchInput) filterMenu();
