var products = JSON.parse(localStorage.getItem('products') || '[]');

var grid             = document.getElementById('products-grid');
var editOverlay      = document.getElementById('editOverlay');
var editForm         = document.getElementById('editForm');
var filterCategory   = document.getElementById('filterCategory');
var searchInput      = document.getElementById('searchInput');
var sortSelect       = document.getElementById('sortSelect');
var currentEditIndex = null;
var searchTimer      = null;

filterCategory.addEventListener('change', applyFilters);
sortSelect.addEventListener('change', applyFilters);
searchInput.addEventListener('input', function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applyFilters, 300);
});

if (products.length === 0) {
  var startBtn = document.createElement('button');
  startBtn.textContent = 'Start';
  startBtn.style.cssText = [
    'display:block', 'margin:60px auto', 'padding:14px 48px',
    'font-family:Outfit,sans-serif', 'font-size:18px', 'font-weight:700',
    'color:#fff', 'background:#6ea8d8', 'border:none',
    'border-radius:12px', 'cursor:pointer',
    'box-shadow:0 4px 20px rgba(110,168,216,.4)'
  ].join(';');

  startBtn.addEventListener('click', function () {
    startBtn.textContent = 'Завантаження...';
    startBtn.disabled = true;

    fetch('https://dummyjson.com/products?limit=100&skip=0')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        products = data.products.map(function (item) {
          return {
            title:       item.title              || '',
            description: item.description        || '',
            price:       item.price              || 0,
            discount:    item.discountPercentage || 0,
            instock:     item.stock              || 0,
            brand:       item.brand              || '',
            category:    item.category           || '',
            picture:     item.thumbnail          || ''
          };
        });
        localStorage.setItem('products', JSON.stringify(products));
        startBtn.remove();
        applyFilters();
      })
      .catch(function () {
        startBtn.textContent = 'Помилка. Спробуйте ще раз';
        startBtn.disabled = false;
      });
  });

  grid.parentNode.insertBefore(startBtn, grid);
} else {
  applyFilters();
}

document.getElementById('editCloseBtn').addEventListener('click', closeEditModal);
editOverlay.addEventListener('click', function (e) {
  if (e.target === editOverlay) closeEditModal();
});

function closeEditModal() {
  editOverlay.classList.remove('active');
  editForm.reset();
  document.querySelectorAll('#editForm .error').forEach(function (el) { el.textContent = ''; });
  currentEditIndex = null;
}

function openEditModal(index) {
  var p = products[index];
  currentEditIndex = index;

  document.getElementById('editTitle').value       = p.title       || '';
  document.getElementById('editDescription').value = p.description || '';
  document.getElementById('editPrice').value        = p.price       || '';
  document.getElementById('editDiscount').value     = p.discount    || 0;
  document.getElementById('editInstock').value      = p.instock     || 0;
  document.getElementById('editBrand').value        = p.brand       || '';
  document.getElementById('editPicture').value      = p.picture     || '';

  var select = document.getElementById('editCategory');
  for (var i = 0; i < select.options.length; i++) {
    if (select.options[i].value === p.category) {
      select.selectedIndex = i;
      break;
    }
  }
  editOverlay.classList.add('active');
}

editForm.addEventListener('submit', function (e) {
  e.preventDefault();

  document.querySelectorAll('#editForm .error').forEach(function (el) { el.textContent = ''; });

  var valid = true;

  ['editTitle', 'editDescription', 'editPrice', 'editPicture'].forEach(function (id) {
    if (!document.getElementById(id).value.trim()) {
      document.getElementById(id + 'Error').textContent = "Поле обов'язкове";
      valid = false;
    }
  });
  ['editPrice', 'editDiscount', 'editInstock'].forEach(function (id) {
    if (Number(document.getElementById(id).value) < 0) {
      document.getElementById(id + 'Error').textContent = "Не може бути від'ємним";
      valid = false;
    }
  });

  if (!valid) return;

  products[currentEditIndex] = {
    title:       document.getElementById('editTitle').value.trim(),
    description: document.getElementById('editDescription').value.trim(),
    price:       Number(document.getElementById('editPrice').value),
    discount:    Number(document.getElementById('editDiscount').value) || 0,
    instock:     Number(document.getElementById('editInstock').value) || 0,
    brand:       document.getElementById('editBrand').value.trim(),
    category:    document.getElementById('editCategory').value,
    picture:     document.getElementById('editPicture').value.trim()
  };

  localStorage.setItem('products', JSON.stringify(products));
  closeEditModal();
  applyFilters();
});

function applyFilters() {
  var category = filterCategory.value.toLowerCase();
  var search   = searchInput.value.toLowerCase().trim();
  var sort     = sortSelect.value;

  var list = products.filter(function (p) {
    var matchCategory = !category || (p.category || '').toLowerCase() === category;
    var matchSearch   = !search
      || (p.title || '').toLowerCase().includes(search)
      || (p.description || '').toLowerCase().includes(search);
    return matchCategory && matchSearch;
  });

  if (sort === 'price-asc')  list.sort(function (a, b) { return a.price - b.price; });
  if (sort === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
  if (sort === 'newest')     list.sort(function (a, b) { return products.indexOf(b) - products.indexOf(a); });
  if (sort === 'oldest')     list.sort(function (a, b) { return products.indexOf(a) - products.indexOf(b); });

  renderCards(list);
}
// renderCards — jQuery

function renderCards(list) {
  var $grid = $('#products-grid');
  $grid.empty();

  if (list.length === 0) {
    var msg = list.length === 0 && products.length === 0
      ? 'Продуктів поки немає. Додайте перший продукт!'
      : 'Нічого не знайдено за вашим запитом.';

    $('<p>')
      .text(products.length === 0
        ? 'Продуктів поки немає. Додайте перший продукт!'
        : 'Нічого не знайдено за вашим запитом.')
      .css({ 'grid-column': '1/-1', 'text-align': 'center', color: '#8892a0', 'font-size': '16px', padding: '40px 0' })
      .appendTo($grid);
    return;
  }

  $.each(list, function (i, p) {
    var originalIndex = products.indexOf(p);

    var $card = $('<div>').addClass('card').css('animation-delay', i * 0.05 + 's');

    var $imgWrap = $('<div>').addClass('card-img-wrap');
    var $img = $('<img>').attr({ src: p.picture || '', alt: p.title, loading: 'lazy' });
    var $discountBadge = $('<span>').addClass('discount-badge').text((p.discount || 0) + '%');
    var $categoryBadge = $('<span>').addClass('category-badge').text(p.category);
    $imgWrap.append($img, $discountBadge, $categoryBadge);

    var $body  = $('<div>').addClass('card-body');
    var $title = $('<div>').addClass('card-title').text(p.title);
    var $desc  = $('<div>').addClass('card-desc').text(p.description);
    $body.append($title, $desc);

    var $footer = $('<div>').addClass('card-footer');
    var $price  = $('<div>').addClass('price').text(p.price + ' ').append($('<span>').text('$'));

    var $editBtn = $('<button>').addClass('edit-btn').attr('title', 'Редагувати').html('<i class="fas fa-pen"></i>');
    var $deleteBtn = $('<button>').addClass('delete-btn').attr('title', 'Видалити').html('<i class="fas fa-trash"></i>');

    // замикання для збереження індексу
    (function (idx) {
      $editBtn.on('click', function () { openEditModal(idx); });
      $deleteBtn.on('click', function () {
        if (confirm('Видалити продукт "' + products[idx].title + '"?')) {
          products.splice(idx, 1);
          localStorage.setItem('products', JSON.stringify(products));
          applyFilters();
        }
      });
    })(originalIndex);
    $footer.append($price, $editBtn, $deleteBtn);

    $card.append($imgWrap, $body, $footer);
    $grid.append($card);
  });
}