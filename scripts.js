let currentSlide = 0;
const slides = document.querySelectorAll('.slide');

function showSlide(index) {
    slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === index);
    });
}

function moveSlide(step) {
    currentSlide = (currentSlide + step + slides.length) % slides.length;
    showSlide(currentSlide);
}

setInterval(() => moveSlide(1), 5000); // Cambia cada 5 segundos

let cart = {}; // To store cart items

function updateQuantity(button, change) {
    // Encuentra el input relacionado
    const quantityInput = button.parentElement.querySelector('.quantity-input');
    const currentQuantity = parseInt(quantityInput.value, 10) || 0; // Si no es un número, tomar 0

    const newQuantity = currentQuantity + change;
    quantityInput.value = newQuantity;

    // Si la cantidad es mayor que 0, actualizamos el carrito
    const itemName = button.closest('.menu-item').querySelector('h3').textContent;
    const priceText = button.closest('.menu-item').querySelector('p strong').nextSibling.nodeValue.trim();
    const price = parseFloat(priceText.replace('$', '').replace(',', ''));

    if (newQuantity > 0) {
        cart[itemName] = { price, quantity: newQuantity };
    } else {
        // Si la cantidad es 0, mostramos el botón de eliminar
        cart[itemName].quantity = 0;
    }

    // Actualizamos el carrito en la vista
    updateCartSummary();
}

function openCart() {
    if (hasPendingPromos()) return editPromo(null, true);
    const modal = document.getElementById('cart-modal');
    const cartItems = document.getElementById('cart-items');
    const modalTotal = document.getElementById('cart-modal-total');

    // Ocultar el cartel "Ver tu pedido"
    const orderSummary = document.getElementById('cart-summary');
    if (orderSummary) {
        orderSummary.style.display = 'none'; 
    }

    // Limpiar los elementos del carrito
    cartItems.innerHTML = '';

    let total = 0;

    for (const [name, { price, quantity }] of Object.entries(cart)) {
        if (cart[name].flavors) {
            cartItems.appendChild(promoRow(name, cart[name]));
            total += price;
            continue;
        }
        const listItem = document.createElement('li');

        // Aquí no reemplazamos los botones "+" y "-" al llegar a 0, solo agregamos la X al lado
        listItem.innerHTML = `
            <span>${name} x</span>
            <div class="quantity-box">
                <button class="quantity-btn" onclick="modifyCartQuantity('${name}', -1)">-</button>
                <input type="number" class="quantity-input" value="${quantity}" onchange="updateItemQuantity('${name}', this.value)">
                <button class="quantity-btn" onclick="modifyCartQuantity('${name}', 1)">+</button>
                
                <!-- La X solo aparece cuando la cantidad es 0 -->
                ${quantity === 0 ? `<span class="remove-btn" onclick="removeFromCart('${name}')">✖</span>` : ''}
            </div>
            <span>$${(price * quantity).toFixed(2)}</span>
        `;

        cartItems.appendChild(listItem);
        total += price * quantity;
    }

    modalTotal.textContent = total.toFixed(2);
    modal.classList.remove('hidden');
    modal.classList.add('visible');
}

function closeCart() {
    const modal = document.getElementById('cart-modal');
    modal.classList.remove('visible');
    modal.classList.add('hidden');

    const orderSummary = document.getElementById('cart-summary');
    if (orderSummary) {
        orderSummary.style.display = 'block'; 
    }
}

function updateCartSummary() {
    if (promoQuantity) {
        const count = promoKeys().length;
        promoQuantity.value = count;
        chooseFlavors.hidden = !count;
        chooseFlavors.textContent = hasPendingPromos() ? 'Elegir ' + count * 4 + ' gustos' : 'Editar gustos';
        document.getElementById('promo-count').textContent = count
            ? count * 4 + ' pizzas · $' + (cart[promoKeys()[0]].price * count).toLocaleString('es-AR')
            : '';
    }
    const cartTotal = document.getElementById('cart-total');
    let total = 0;

    for (const { price, quantity } of Object.values(cart)) {
        total += price * quantity;
    }

    cartTotal.textContent = total.toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}


function sendOrderToWhatsApp() {
    if (hasPendingPromos()) return editPromo(null, true);
    let name = document.getElementById("name").value.trim();
    let method = document.querySelector('input[name="method"]:checked').value;
    let comments = document.getElementById("comments").value.trim();
    let total = document.getElementById("cart-modal-total").innerText;

    let productList = "";
    for (const [itemName, { price, quantity }] of Object.entries(cart)) {
        if (cart[itemName].flavors) {
            productList += `• Promo 3 ($${price}): ${cart[itemName].flavors.join(' + ')}\n`;
            continue;
        }
        productList += `• ${itemName} x ${quantity} $${(price * quantity).toFixed(2)}\n`;
    }

    let phoneNumber = "5491172044728";
    let message = `Hola!! Quisiera hacer un pedido:\n\n` +
                  ` Nombre: ${name}\n` +
                  ` Método de entrega: ${method}\n` +
                  ` Comentarios: ${comments}\n` +
                  ` Productos:\n${productList}\n` +
                  ` Total: $${total}\n`;

    let encodedMessage = encodeURIComponent(message);
    let whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(whatsappUrl, "_blank");
}

function modifyCartQuantity(itemName, change) {
    if (!cart[itemName]) return;

    cart[itemName].quantity = Math.max(0, cart[itemName].quantity + change);
    openCart();
    updateCartSummary();
}

function updateItemQuantity(itemName, newQuantity) {
    const quantity = parseInt(newQuantity, 10);
    if (isNaN(quantity) || quantity < 0) {
        alert('La cantidad debe ser un número mayor o igual a 0.');
        return;
    }

    if (cart[itemName]) {
        cart[itemName].quantity = quantity;
    }

    openCart();
    updateCartSummary();
}

function removeFromCart(itemName) {
    // Eliminar el artículo del carrito
    delete cart[itemName];

    // Reabrir el carrito después de eliminar el artículo
    openCart();
    updateCartSummary();
}

function toggleAddress() {
    const deliveryOption = document.querySelector('input[name="method"]:checked').value;
    const addressSection = document.getElementById("address-section");

    if (deliveryOption === "delivery") {
        addressSection.classList.remove("hidden");
    } else {
        addressSection.classList.add("hidden");
    }
}

// Cada promoción se guarda por separado para poder editar sus cuatro pizzas.
const chooseFlavors = document.getElementById('choose-flavors');
const flavorDialog = document.getElementById('flavor-dialog');
const promoQuantity = document.getElementById('promo-quantity');
let nextPromo = 1;

function promoKeys() {
    return Object.keys(cart).filter(key => cart[key].flavors);
}

function hasPendingPromos() {
    return promoKeys().some(key => cart[key].flavors.length !== 4);
}

function changePromoCount(delta) {
    if (delta > 0) {
        const card = chooseFlavors.closest('.menu-item');
        const price = Number(card.querySelector('p strong').nextSibling.nodeValue.replace(/[^0-9]/g, ''));
        cart['promo-' + nextPromo++] = { price, quantity: 1, flavors: [] };
    } else {
        const last = promoKeys().pop();
        if (last) delete cart[last];
    }
    updateCartSummary();
}

function editPromo(key = null, showCart = false) {
    const keys = key ? [key] : promoKeys();
    if (!keys.length) return;
    const draft = keys.map(id => cart[id].flavors.slice());
    let page = Math.max(0, draft.findIndex(group => group.length !== 4));
    const fields = document.getElementById('flavor-fields');
    const previous = document.getElementById('previous-promo');
    const save = document.getElementById('save-flavors');
    const flavors = ['Muzzarella', ...Array.from(
        document.querySelectorAll('#menu .menu-container:not(:first-of-type) .menu-item h3'),
        title => title.textContent.trim()
    )];

    function renderPage() {
        document.getElementById('flavor-title').textContent = keys.length > 1
            ? 'Promo 3 · ' + (page + 1) + ' de ' + keys.length : 'Armá tu Promo 3';
        document.getElementById('flavor-info').textContent =
            'Elegí 4 gustos. Podés repetirlos.';
        fields.replaceChildren();
        for (let i = 0; i < 4; i++) {
            const label = document.createElement('label');
            label.textContent = 'Pizza ' + (page * 4 + i + 1);
            const select = document.createElement('select');
            select.required = true;
            select.add(new Option('Elegí un gusto', ''));
            flavors.forEach(flavor => select.add(new Option(flavor, flavor)));
            select.value = draft[page][i] || '';
            label.append(select);
            fields.append(label);
        }
        previous.hidden = page === 0;
        save.textContent = page + 1 < keys.length ? 'Siguiente promo' : 'Guardar gustos';
        flavorDialog.scrollTop = 0;
        if (flavorDialog.open) fields.querySelector('select').focus();
    }

    const readPage = () => Array.from(fields.querySelectorAll('select'), el => el.value);
    previous.onclick = () => {
        if (!page) return;
        draft[page] = readPage();
        page--;
        renderPage();
    };
    document.getElementById('flavor-form').onsubmit = event => {
        event.preventDefault();
        const selected = readPage();
        if (selected.length !== 4 || selected.some(value => !flavors.includes(value))) return;
        draft[page] = selected;
        if (page + 1 < keys.length) {
            page++;
            renderPage();
            return;
        }
        keys.forEach((id, i) => { cart[id].flavors = draft[i]; });
        flavorDialog.close();
        updateCartSummary();
        if (key || showCart) openCart();
    };
    renderPage();
    flavorDialog.showModal();
}

function promoRow(key, promo) {
    const row = document.createElement('li');
    row.className = 'promo-row';
    const title = document.createElement('strong');
    title.textContent = 'Promo 3 · $' + promo.price.toLocaleString('es-AR');
    const detail = document.createElement('span');
    detail.textContent = promo.flavors.join(' + ');
    const edit = document.createElement('button');
    edit.textContent = 'Editar gustos';
    edit.onclick = () => editPromo(key);
    const remove = document.createElement('button');
    remove.textContent = 'Quitar';
    remove.onclick = () => removeFromCart(key);
    row.append(title, detail, edit, remove);
    return row;
}

if (chooseFlavors) {
    chooseFlavors.onclick = () => editPromo();
    document.getElementById('cancel-flavors').onclick = () => flavorDialog.close();
}
