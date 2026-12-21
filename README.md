# skeleton-bone-quiz

Interactive quiz to learn the **bones and joints** of the human skeleton. Static web app in **Spanish**, **English**, and **Russian**, ready for [GitHub Pages](https://pages.github.com/).

**Live site:** [https://miguelenru.github.io/skeleton-bone-quiz/](https://miguelenru.github.io/skeleton-bone-quiz/)

![Screenshot of the skeleton quiz (Spanish)](docs/screenshot-es.png)

---

## ES · Español

### ¿Qué es?

Un test autocorregible con un esqueleto numerado (ilustración propia del autor). A la izquierda verás solo la figura; a la derecha escribes los nombres de los **huesos (1–17)** y **articulaciones (18–25)**.

### Cómo usarlo

1. Abre el enlace o el archivo `index.html` (también funciona sin conexión si tienes la carpeta completa).
2. Escribe cada respuesta. No importan mayúsculas ni tildes.
3. Los términos entre paréntesis tienen **varios huecos** (aceptados en cualquier orden).
4. Usa **Comprobar**, **Ver soluciones de los fallos**, **Desordenar** y **Reiniciar**.
5. Marca **Corregir al escribir** para feedback inmediato. **Enter** pasa al siguiente campo.
6. Al enfocar un campo, el número correspondiente **se ilumina** en el dibujo.

### Idioma

- Botones **ES / EN / RU** en la cabecera.
- También: `?lang=en` o `?lang=ru` en la URL (`es` es el valor por defecto).

### Recorrido de audio

Barra **Reproducir todo el cuerpo**: voz natural (ES / EN / RU), resaltado animado en el dibujo y en la lista, velocidad y pausa entre partes. Botón **🔊** en cada fila. Los MP3 están en `assets/audio/`; para regenerarlos: `pip install -r requirements.txt` y `python3 scripts/generate_audio.py`.

### Publicación

El repositorio incluye un workflow de GitHub Actions (`.github/workflows/deploy-pages.yml`) que publica el sitio en cada push a `main`. En la configuración del repositorio, activa **GitHub Pages** con origen **GitHub Actions**.

---

## EN · English

### What is it?

A self-checking quiz with a numbered skeleton diagram (original artwork by the repo owner). The left side shows only the figure; on the right you type **bone (1–17)** and **joint (18–25)** names.

### How to use

1. Open the live link or `index.html` offline (keep the whole project folder).
2. Type each answer. Case and accents do not matter.
3. Parenthetical terms use **multiple blanks** (any order).
4. Buttons: **Check**, **Show solutions for wrong ones**, **Shuffle**, **Reset**.
5. Enable **Check as you type** for live feedback. **Enter** moves to the next blank.
6. Focusing a field **highlights** the matching number on the skeleton.

### Language

- **ES / EN / RU** switcher in the header.
- URL: `?lang=en`, `?lang=ru`, or default Spanish.

### Deployment

GitHub Actions deploys on push to `main`. Enable **GitHub Pages → Source: GitHub Actions** in the repository settings.

---

## RU · Русский

### Что это?

Интерактивный тест с пронумерованной схемой скелета (иллюстрация автора репозитория). Слева — только рисунок; справа вы вводите **кости (1–17)** и **суставы (18–25)**.

### Как пользоваться

1. Откройте ссылку или `index.html` офлайн (нужна вся папка проекта).
2. Вводите названия. Регистр не важен; **ё** считается как **е**.
3. Части в скобках — **отдельные поля** (в любом порядке).
4. Кнопки: **Проверить**, **Показать ответы для ошибок**, **Перемешать**, **Сбросить**.
5. Включите **Проверять при вводе**. **Enter** — следующее поле.
6. При фокусе на поле соответствующий номер **подсвечивается** на схеме.

### Язык

- Переключатель **ES / EN / RU** в шапке.
- В URL: `?lang=ru`, `?lang=en` (по умолчанию — испанский).

### Публикация

Workflow GitHub Actions публикует сайт при push в `main`. В настройках репозитория включите **GitHub Pages → GitHub Actions**.

---

## License · Licencia · Лицензия

### EN · English

[LICENSE](LICENSE): **Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)**, with an **additional restriction** that no commercial or for-profit company or entity may use, distribute, or incorporate this software, quiz, or skeleton illustration.

- **Attribution required:** credit **Miguel de la Cruz (Miguelenru)**.
- **Non-commercial only:** no for-profit or commercial use; must remain free.
- **Skeleton illustration** © Miguel de la Cruz (Miguelenru); same license and restrictions as the rest of the project.

This project is **not** offered under an OSI open-source license (formerly MIT).

### ES · Español

[LICENCIA](LICENSE): **Creative Commons Atribución-NoComercial 4.0 Internacional (CC BY-NC 4.0)**, con la **restricción adicional** de que ninguna empresa u organización con actividad comercial o con ánimo de lucro puede usar, distribuir o incorporar este software, test o ilustración del esqueleto.

- **Atribución obligatoria:** credite a **Miguel de la Cruz (Miguelenru)**.
- **Solo uso no comercial:** sin fines de lucro ni uso comercial; debe seguir siendo gratuito.
- **Ilustración del esqueleto** © Miguel de la Cruz (Miguelenru); misma licencia y restricciones que el resto del proyecto.

Este proyecto **no** se ofrece bajo una licencia de código abierto de la OSI (antes MIT).

### RU · Русский

[ЛИЦЕНЗИЯ](LICENSE): **Creative Commons «Атрибуция — Некоммерческое использование» 4.0 Международная (CC BY-NC 4.0)** с **дополнительным ограничением**: ни одна коммерческая или коммерческая компания/организация не может использовать, распространять или включать это программное обеспечение, тест или иллюстрацию скелета.

- **Обязательная атрибуция:** указывайте **Miguel de la Cruz (Miguelenru)**.
- **Только некоммерческое использование:** без извлечения прибыли; доступ должен оставаться бесплатным.
- **Иллюстрация скелета** © Miguel de la Cruz (Miguelenru); та же лицензия и ограничения, что и для всего проекта.

Проект **не** распространяется по лицензии OSI для открытого ПО (ранее MIT).