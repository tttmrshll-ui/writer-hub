document.addEventListener("DOMContentLoaded", () => {
  const books = JSON.parse(localStorage.getItem("books")) || [];
  const index = Number(localStorage.getItem("currentBook"));

  if (isNaN(index) || !books[index]) {
    window.location.href = "books.html";
    return;
  }

  const book = books[index];
  const bookSubtitle = document.getElementById("bookSubtitle");
  const pageTitle = document.getElementById("pageTitle");
  const heroesList = document.getElementById("heroesList");
  const addHeroBtn = document.getElementById("addHeroBtn");
  const clearHeroesBtn = document.getElementById("clearHeroesBtn");
  const saveStatus = document.getElementById("saveStatus");

  function capitalizeWords(text) {
    return text
      .trim()
      .split(" ")
      .filter(Boolean)
      .map(word => word[0]?.toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  }

  bookSubtitle.textContent = book.title ? `Книга «${capitalizeWords(book.title)}»` : "Книга";
  pageTitle.textContent = "Персонажи";
  book.heroes = book.heroes || [];
  let lastDeletedHero = null;
  let lastDeletedIndex = null;
  let undoTimer = null;
  let undoInterval = null;

  function save() {
    books[index] = book;
    localStorage.setItem("books", JSON.stringify(books));
    saveStatus.innerText = "Сохранено";
  }

  function createHeroCard(hero, position) {
    const card = document.createElement("div");
    card.className = "hero-card";
    card.innerHTML = `
      <div class="hero-top">
        <div class="hero-avatar" style="background-image: url('${hero.photo || ""}');" title="Нажми, чтобы добавить фото">
          ${hero.photo ? "" : "+"}
        </div>
        <div class="hero-fields">
          <input class="hero-input hero-name" placeholder="Имя персонажа" value="${hero.name || ""}" />
          <input class="hero-input hero-age" placeholder="Возраст" value="${hero.age || ""}" />
          <input class="hero-input hero-role" placeholder="Род деятельности" value="${hero.role || ""}" />
        </div>
      </div>
      <div class="relations-grid">
        <textarea class="hero-textarea hero-relations-close" placeholder="Отношения: близкие">${hero.relations_close || ""}</textarea>
        <textarea class="hero-textarea hero-relations-complex" placeholder="Отношения: сложные">${hero.relations_complex || ""}</textarea>
        <textarea class="hero-textarea hero-relations-neutral" placeholder="Отношения: нейтральные">${hero.relations_neutral || ""}</textarea>
      </div>
      <div class="traits-section">
        <div class="traits-input-row">
          <input class="hero-input trait-input" placeholder="Добавить черту" />
          <button class="quick-btn add-trait-btn" type="button">Добавить</button>
        </div>
        <ul class="traits-list"></ul>
      </div>
      <div class="hero-actions">
        <button class="delete-btn" type="button">Удалить</button>
      </div>
      <input type="file" accept="image/*" class="hero-photo-input" style="display:none" />
    `;

    const nameInput = card.querySelector(".hero-name");
    const ageInput = card.querySelector(".hero-age");
    const roleInput = card.querySelector(".hero-role");
    const relationsClose = card.querySelector('.hero-relations-close');
    const relationsComplex = card.querySelector('.hero-relations-complex');
    const relationsNeutral = card.querySelector('.hero-relations-neutral');
    const traitInput = card.querySelector('.trait-input');
    const addTraitBtn = card.querySelector('.add-trait-btn');
    const traitsListEl = card.querySelector('.traits-list');
    const deleteBtn = card.querySelector(".delete-btn");
    const photoInput = card.querySelector(".hero-photo-input");
    const avatar = card.querySelector(".hero-avatar");
    const saveCardBtn = document.createElement('button'); 
    saveCardBtn.type = 'button'; 
    saveCardBtn.className = 'quick-btn save-card-btn'; 
    saveCardBtn.textContent = 'Сохранить персонажа';
    const actions = card.querySelector('.hero-actions'); 
    actions.insertBefore(saveCardBtn, actions.firstChild);

    function updateHero() {
      book.heroes[position] = {
        ...book.heroes[position],
        name: nameInput.value,
        age: ageInput.value,
        role: roleInput.value,
        relations_close: relationsClose.value,
        relations_complex: relationsComplex.value,
        relations_neutral: relationsNeutral.value,
        traits: book.heroes[position].traits || [],
        photo: book.heroes[position]?.photo || hero.photo || "",
        isSummaryView: book.heroes[position]?.isSummaryView || false
      };
      save();
    }

    nameInput.addEventListener("input", updateHero);
    ageInput.addEventListener("input", updateHero);
    roleInput.addEventListener("input", updateHero);
    relationsClose.addEventListener('input', updateHero);
    relationsComplex.addEventListener('input', updateHero);
    relationsNeutral.addEventListener('input', updateHero);

    avatar.addEventListener('click', () => photoInput.click());

    photoInput.addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        book.heroes[position] = book.heroes[position] || {};
        book.heroes[position].photo = reader.result;
        avatar.style.backgroundImage = `url('${reader.result}')`;
        avatar.textContent = "";
        save();
      };
      reader.readAsDataURL(file);
    });

    // create and save a small character card image (thumbnail)
    saveCardBtn.addEventListener('click', () => {
      try {
      const heroObj = book.heroes[position] = book.heroes[position] || {};
      const canvas = document.createElement('canvas');
      const W = 320, H = 120; 
      canvas.width = W; 
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      
      // background
      ctx.fillStyle = '#ffffff'; 
      ctx.fillRect(0,0,W,H);
      
      // draw avatar (left)
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        // avatar area
        ctx.fillStyle = '#f3f4f6'; 
        ctx.fillRect(8,8,104,104);
        
        // draw image cover
        const sw = img.width, sh = img.height;
        ctx.drawImage(img, 0,0,sw,sh, 8,8,104,104);
        
        // text
        ctx.fillStyle = '#0f172a'; 
        ctx.font = '16px Arial'; 
        ctx.textBaseline = 'top';
        const name = String(heroObj.name || 'Персонаж');
        const role = String(heroObj.role || '');
        ctx.fillText(name, 124, 16);
        ctx.fillStyle = '#475569'; 
        ctx.font = '13px Arial'; 
        ctx.fillText(role, 124, 40);
        
        // export
        try {
          const data = canvas.toDataURL('image/png');
          heroObj.card = data;
          heroObj.isSummaryView = true;
          book.heroes[position] = heroObj;
          save();
          showSummary();
        } catch (err) { 
          alert('Не удалось сохранить карточку: ' + err.message); 
        }
      };
      
      // if photo exists use it, else draw placeholder from initials
      if (book.heroes[position] && book.heroes[position].photo) {
        img.src = book.heroes[position].photo;
      } else if (hero.photo) {
        img.src = hero.photo;
      } else {
        // draw placeholder directly without image
        ctx.fillStyle = '#e2e8f0'; 
        ctx.fillRect(8,8,104,104);
        ctx.fillStyle = '#0f172a'; 
        ctx.font = '20px Arial'; 
        ctx.textBaseline = 'middle';
        const name = String(book.heroes[position] && book.heroes[position].name ? book.heroes[position].name : hero.name || '');
        const initials = ( (name||'').split(' ').map(s=>s[0]).join('').slice(0,2) ).toUpperCase();
        ctx.fillText(initials, 8+30, 8+52);
        const data = canvas.toDataURL('image/png');
        heroObj.card = data;
        heroObj.isSummaryView = true;
        book.heroes[position] = heroObj;
        save();
        showSummary();
      }
      } catch (err) { 
        alert('Ошибка при создании карточки: ' + (err && err.message)); 
      }
    });

    // показать компактную карточку вместо формы
    const makeSummaryElement = () => {
      const h = book.heroes[position] || {};
      const wrap = document.createElement('div');
      wrap.className = 'hero-summary-card';
      wrap.innerHTML = `
        <div style="display:flex;gap:12px;align-items:flex-start;">
          <img src="${h.photo||''}" style="width:120px;height:120px;border-radius:12px;object-fit:cover;border:1px solid var(--color-border);flex-shrink:0;background-color:var(--color-bg-tertiary);" alt="${h.name||'Персонаж'}" />
          <div style="flex:1">
            <h3 style="margin:0;font-size:1.05rem">${h.name||'Без имени'}</h3>
            <div style="color:var(--color-text-secondary);margin-top:6px">${h.role||''}${h.age?(', '+h.age):''}</div>
            <div style="margin-top:8px;color:var(--color-text-tertiary);font-size:0.95rem">${(h.traits||[]).slice(0,5).join(', ')}</div>
          </div>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
          <button class="quick-btn edit-hero-btn" type="button">Редактировать</button>
          <button class="delete-hero-btn delete-btn" type="button">Удалить</button>
        </div>
      `;

      const editBtn = wrap.querySelector('.edit-hero-btn');
      const delBtn = wrap.querySelector('.delete-hero-btn');

      editBtn.addEventListener('click', () => {
        book.heroes[position].isSummaryView = false;
        save();
        const newCard = createHeroCard(book.heroes[position] || {}, position);
        wrap.parentNode.replaceChild(newCard, wrap);
      });

      delBtn.addEventListener('click', () => {
          const deleted = book.heroes[position];
          const delIndex = position;
          book.heroes.splice(position, 1);
          save();
          render();
          window.undoManager.register('Персонаж удалён', () => {
            book.heroes.splice(delIndex, 0, deleted);
            save();
            render();
          });

      });

      return wrap;
    };

    function showSummary() {
      try {
        const summary = makeSummaryElement();
        if (card.parentNode) card.parentNode.replaceChild(summary, card);
      } catch (e) { 
        console.warn('showSummary error', e); 
      }
    }

    function renderTraits() {
      traitsListEl.innerHTML = '';
      const traits = book.heroes[position].traits || [];
      traits.forEach((t, i) => {
        const li = document.createElement('li');
        li.textContent = t;
        const rem = document.createElement('button');
        rem.type = 'button';
        rem.textContent = 'x';
        rem.addEventListener('click', () => {
          traits.splice(i, 1);
          book.heroes[position].traits = traits;
          save();
          renderTraits();
        });
        li.appendChild(rem);
        traitsListEl.appendChild(li);
      });
    }

    addTraitBtn.addEventListener('click', () => {
      const v = traitInput.value.trim();
      if (!v) return;
      book.heroes[position].traits = book.heroes[position].traits || [];
      book.heroes[position].traits.push(v);
      traitInput.value = '';
      save();
      renderTraits();
    });

    // initial render traits
    book.heroes[position].traits = book.heroes[position].traits || [];
    renderTraits();

    deleteBtn.addEventListener('click', () => {
      const deleted = book.heroes[position];
      const delIndex = position;
      book.heroes.splice(position, 1);
      save();
      render();
      window.undoManager.register('Персонаж удалён', () => {
        book.heroes.splice(delIndex, 0, deleted);
        save();
        render();
      });
    });

    return card;
  }

  // undo handled by undoManager

  function render() {
    heroesList.innerHTML = "";

    if (!book.heroes.length) {
      heroesList.innerHTML = `<p style="color:#64748b;">Добавь персонажа — карточки появятся здесь.</p>`;
      return;
    }

    book.heroes.forEach((hero, index) => {
      const card = createHeroCard(hero, index);
      heroesList.appendChild(card);
      
      // If hero was saved as summary view, show compact version immediately
      if (hero.isSummaryView) {
        const summaryCard = document.createElement('div');
        summaryCard.className = 'hero-summary-card';
        const h = hero;
        summaryCard.innerHTML = `
          <div style="display:flex;gap:12px;align-items:flex-start;">
            <img src="${h.photo||''}" style="width:120px;height:120px;border-radius:12px;object-fit:cover;border:1px solid var(--color-border);flex-shrink:0;background-color:var(--color-bg-tertiary);" alt="${h.name||'Персонаж'}" />
            <div style="flex:1">
              <h3 style="margin:0;font-size:1.05rem">${h.name||'Без имени'}</h3>
              <div style="color:var(--color-text-secondary);margin-top:6px">${h.role||''}${h.age?(', '+h.age):''}</div>
              <div style="margin-top:8px;color:var(--color-text-tertiary);font-size:0.95rem">${(h.traits||[]).slice(0,5).join(', ')}</div>
            </div>
          </div>
          <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
            <button class="quick-btn edit-hero-btn" type="button">Редактировать</button>
            <button class="delete-hero-btn delete-btn" type="button">Удалить</button>
          </div>
        `;
        
        const editBtn = summaryCard.querySelector('.edit-hero-btn');
        const delBtn = summaryCard.querySelector('.delete-hero-btn');
        
        editBtn.addEventListener('click', () => {
          book.heroes[index].isSummaryView = false;
          save();
          const newCard = createHeroCard(book.heroes[index] || {}, index);
          summaryCard.parentNode.replaceChild(newCard, summaryCard);
        });
        
        delBtn.addEventListener('click', () => {
          const deleted = book.heroes[index];
          const delIndex = index;
          book.heroes.splice(index, 1);
          save();
          render();
          window.undoManager.register('Персонаж удалён', () => {
            book.heroes.splice(delIndex, 0, deleted);
            save();
            render();
          });
        });
        
        card.parentNode.replaceChild(summaryCard, card);
      }
    });
  }

  addHeroBtn.addEventListener("click", () => {
    book.heroes.push({ 
      name: "", 
      age: "", 
      role: "", 
      relations_close: "", 
      relations_complex: "", 
      relations_neutral: "", 
      traits: [], 
      photo: "",
      isSummaryView: false
    });
    save();
    render();
  });

  clearHeroesBtn.addEventListener("click", () => {
    book.heroes = [];
    save();
    render();
  });

  render();
});
