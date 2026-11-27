const API_URL = "https://llef-slide-app.onrender.com";

let editingId = null;
let simplePicker = null;
let allSlides = [];
let allAnswers = [];

function showMessage(text, color) {
  const messageBox = document.getElementById("message");
  messageBox.textContent = text;
  messageBox.style.color = color;
}
function compressImage(file) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();

    reader.onload = function () {
      const img = new Image();

      img.onload = function () {
        const maxSize = 800;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          const scale = maxSize / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };

      img.onerror = function () {
        reject(new Error("Could not read this image."));
      };

      img.src = reader.result;
    };

    reader.onerror = function () {
      reject(new Error("Could not read this file."));
    };

    reader.readAsDataURL(file);
  });}
function createImagePicker(initialValues) {
  const MAX_IMAGES = 6;
  let images = [];

  if (Array.isArray(initialValues)) {
    images = initialValues.filter(Boolean);
  } else if (initialValues) {
    images = [initialValues];
  }

  const wrapper = document.createElement("div");
  wrapper.className = "imagePicker";

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.multiple = true;

  const hint = document.createElement("p");
  hint.className = "imageStatus";
  hint.textContent = "You can choose more than one image (up to " + MAX_IMAGES + "). Choose again to add more.";

  const status = document.createElement("p");
  status.className = "imageStatus";

  const previewBox = document.createElement("div");
  previewBox.style.display = "flex";
  previewBox.style.flexWrap = "wrap";
  previewBox.style.gap = "8px";

  wrapper.appendChild(fileInput);
  wrapper.appendChild(hint);
  wrapper.appendChild(status);
  wrapper.appendChild(previewBox);
  function refresh() {
    previewBox.innerHTML = "";

    for (let i = 0; i < images.length; i++) {
      const item = document.createElement("div");

      const img = document.createElement("img");
      img.src = images[i];
      img.alt = "Selected image " + (i + 1);

      img.addEventListener("error", function () {
        const note = document.createElement("p");
        note.className = "imageStatus";
        note.textContent = "(this image could not be shown, it may be a missing file)";
        img.replaceWith(note);
      });

      const label = document.createElement("p");
      label.className = "imageStatus";
      label.textContent = "Image " + (i + 1);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "danger";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", function () {
        images.splice(i, 1);
        status.textContent = "";
        refresh();
      });
      const leftBtn = document.createElement("button");
      leftBtn.type = "button";
      leftBtn.className = "secondary small";
      leftBtn.textContent = "\u25C0";
      leftBtn.title = "Move this image earlier";
      leftBtn.disabled = i === 0;
      leftBtn.addEventListener("click", function () {
        moveImage(i, -1);
      });

      const rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.className = "secondary small";
      rightBtn.textContent = "\u25B6";
      rightBtn.title = "Move this image later";
      rightBtn.disabled = i === images.length - 1;
      rightBtn.addEventListener("click", function () {
        moveImage(i, 1);
      });

      item.appendChild(img);
      item.appendChild(label);
      item.appendChild(leftBtn);
      item.appendChild(rightBtn);
      item.appendChild(removeBtn);
      previewBox.appendChild(item);
    }}
  function moveImage(index, direction) {
    const target = index + direction;

    if (target < 0 || target >= images.length) {
      return;
    }

    const moved = images[index];
    images[index] = images[target];
    images[target] = moved;
    refresh();
  }

  fileInput.addEventListener("change", function () {
    const files = Array.from(fileInput.files);

    if (files.length === 0) {
      return;
    }

    for (let i = 0; i < files.length; i++) {
      if (!files[i].type.startsWith("image/")) {
        status.textContent = "Please choose image files only (jpg, png, webp).";
        fileInput.value = "";
        return;
      }
    }

    if (images.length + files.length > MAX_IMAGES) {
      status.textContent = "Too many images. The maximum is " + MAX_IMAGES + " per slide or row.";
      fileInput.value = "";
      return;
    }

    status.textContent = "Processing the images...";

    Promise.all(files.map(compressImage))
      .then(function (dataUrls) {
        images = images.concat(dataUrls);
        status.textContent = "";
        fileInput.value = "";
        refresh();
      })
      .catch(function (error) {
        status.textContent = error.message;
        fileInput.value = "";
      });
  });

  refresh();

  return {
    element: wrapper,
    getValue: function () {
      return images.slice();
    }
  };
}

function getSlideImages(slide) {
  if (Array.isArray(slide.images) && slide.images.length > 0) {
    return slide.images;
  }
  return slide.image ? [slide.image] : [];
}

function getRowImages(row) {
  if (Array.isArray(row.images) && row.images.length > 0) {
    return row.images;
  }
  return row.multimedia ? [row.multimedia] : [];
}

function mountSimplePicker(value) {
  const container = document.getElementById("s_imageBox");
  container.innerHTML = "";

  simplePicker = createImagePicker(value);
  container.appendChild(simplePicker.element);
}========
function toggleFields() {
  const type = document.getElementById("slideType").value;

  if (type === "simple") {
    document.getElementById("simpleFields").style.display = "block";
    document.getElementById("vqFields").style.display = "none";
  } else {
    document.getElementById("simpleFields").style.display = "none";
    document.getElementById("vqFields").style.display = "block";
    if (document.getElementsByClassName("rowBox").length === 0) {
      addRow();
    }}}
function addRow(rowData) {
  const container = document.getElementById("rowsContainer");
  const rowNumber = container.children.length + 1;

  const box = document.createElement("div");
  box.className = "rowBox";
  box.innerHTML =
    "<h4>Row " + rowNumber + "</h4>" +
    "<label>WD (written description, optional)</label>" +
    "<input type='text' class='r_wd'>" +
    "<label>VD (read aloud and shown on the slide, optional)</label>" +
    "<textarea class='r_vd'></textarea>" +
    "<label>Image (optional)</label>" +
    "<div class='r_imageBox'></div>" +
    "<label>Video link (optional, for example a YouTube link)</label>" +
    "<input type='text' class='r_video' placeholder='https://www.youtube.com/watch?v=...'>" +
    "<label>Study materials (optional)</label>" +
    "<input type='text' class='r_study'>" +
    "<label>Time (minutes, required)</label>" +
    "<input type='number' class='r_time' step='0.01' min='0'>" +
    "<div class='checkRow'><input type='checkbox' class='r_isQuestion'> This row is a question (the VD is the question text)</div>" +
    "<label>Correct answer (only if it is a question). For more than one accepted answer, separate them with | , for example: ampere|amps|a</label>" +
    "<input type='text' class='r_answer'>" +
    "<button type='button' class='danger removeRowBtn'>Remove this row</button>";

  container.appendChild(box);
  const picker = createImagePicker(rowData ? getRowImages(rowData) : []);
  box.querySelector(".r_imageBox").appendChild(picker.element);
  box.imagePicker = picker;

  if (rowData) {
    box.querySelector(".r_wd").value = rowData.wd || "";
    box.querySelector(".r_vd").value = rowData.vd || "";
    box.querySelector(".r_video").value = rowData.video || "";
    box.querySelector(".r_study").value = rowData.studyMaterials || "";
    box.querySelector(".r_time").value = rowData.time;
    box.querySelector(".r_isQuestion").checked = rowData.isQuestion === true;
    box.querySelector(".r_answer").value = rowData.answer || "";
  }

  box.querySelector(".removeRowBtn").addEventListener("click", function () {
    box.remove();
    renumberRows();
  });}

function renumberRows() {
  const headings = document.querySelectorAll(".rowBox h4");
  for (let i = 0; i < headings.length; i++) {
    headings[i].textContent = "Row " + (i + 1);
  }}
function collectRows() {
  const boxes = document.getElementsByClassName("rowBox");
  const rows = [];

  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const vd = box.querySelector(".r_vd").value.trim();
    const images = box.imagePicker.getValue();
    const video = box.querySelector(".r_video").value.trim();
    const studyMaterials = box.querySelector(".r_study").value.trim();
    const timeText = box.querySelector(".r_time").value;
    const isQuestion = box.querySelector(".r_isQuestion").checked;
    const answer = box.querySelector(".r_answer").value.trim();
    if (vd === "" && images.length === 0 && video === "" && studyMaterials === "") {
      showMessage("Row " + (i + 1) + ": add at least a VD, an image, a video link or study materials.", "red");
      return null;
    }
    if (timeText === "") {
      showMessage("Row " + (i + 1) + ": Time is required.", "red");
      return null;
    }
  
    if (isQuestion && vd === "") {
      showMessage("Row " + (i + 1) + ": a question needs a VD (the question text).", "red");
      return null;
    }
    if (isQuestion && answer === "") {
      showMessage("Row " + (i + 1) + ": a question needs a correct answer.", "red");
      return null;
    }

    rows.push({
      wd: box.querySelector(".r_wd").value.trim(),
      vd: vd,
      images: images,
      video: video,
      studyMaterials: studyMaterials,
      time: Number(timeText),
      isQuestion: isQuestion,
      answer: answer
    });
  }

  return rows;
}
function saveSlide() {
  const type = document.getElementById("slideType").value;
  const title = document.getElementById("title").value.trim();
  let slideData;

  if (type === "simple") {
    const text = document.getElementById("s_text").value.trim();
    const vd = document.getElementById("s_vd").value.trim();
    const images = simplePicker.getValue();
    const video = document.getElementById("s_video").value.trim();
    const timeText = document.getElementById("s_time").value;

    if (title === "") {
      showMessage("Title is required for a simple slide.", "red");
      return;
    }

    if (text === "" && vd === "" && images.length === 0 && video === "") {
      showMessage("Add some text, a VD, an image or a video link.", "red");
      return;
    }
    if (timeText === "") {
      showMessage("Time is required.", "red");
      return;
    }

    slideData = {
      type: "simple",
      published: document.getElementById("published").checked,
      title: title,
      text: text,
      vd: vd,
      images: images,
      video: video,
      time: Number(timeText)
    };
  } else {
    const rows = collectRows();

    if (rows === null) {
      return;
    }
    if (rows.length === 0) {
      showMessage("Add at least one row.", "red");
      return;
    }

    slideData = {
      type: "vq",
      published: document.getElementById("published").checked,
      title: title,
      rows: rows
    };
  }

  const isEditing = editingId !== null;
  const url = isEditing ? API_URL + "/api/slides/" + editingId : API_URL + "/api/slides";
  const method = isEditing ? "PUT" : "POST";
  const saveBtn = document.getElementById("saveBtn");
  saveBtn.disabled = true;

  showMessage("Saving... (the server may take up to a minute to wake up)", "#555");

  fetch(url, {
    method: method,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(slideData)
  })
    .then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          throw new Error(data.message || "Could not save the slide");
        }
        return data;
      });
    })
    .then(function () {
      if (isEditing) {
        exitEditMode();
        showMessage("Slide updated!", "green");
      } else {
        clearForm();
        showMessage("Slide saved!", "green");
      }
      loadSlideList();
    })
    .catch(function (error) {
      showMessage("Error: " + error.message, "red");
    })
    .finally(function () {
      saveBtn.disabled = false;
    });}
function resetFields() {
  document.getElementById("title").value = "";
  document.getElementById("published").checked = true;
  document.getElementById("s_text").value = "";
  document.getElementById("s_vd").value = "";
  document.getElementById("s_video").value = "";
  document.getElementById("s_time").value = "";
  document.getElementById("rowsContainer").innerHTML = "";
  mountSimplePicker("");
}

function clearForm() {
  resetFields();

  if (document.getElementById("slideType").value === "vq") {
    addRow();
  }}
function startEdit(slide) {
  editingId = slide._id;

  const type = slide.type === "vq" ? "vq" : "simple";

  resetFields();
  document.getElementById("slideType").value = type;
  toggleFields();

  document.getElementById("title").value = slide.title || "";
  document.getElementById("published").checked = slide.published !== false;

  if (type === "simple") {
    document.getElementById("s_text").value = slide.text || "";
    document.getElementById("s_vd").value = slide.vd || "";
    document.getElementById("s_video").value = slide.video || "";
    document.getElementById("s_time").value = slide.time;
    mountSimplePicker(getSlideImages(slide));
  } else {
  
    document.getElementById("rowsContainer").innerHTML = "";
    for (let i = 0; i < slide.rows.length; i++) {
      addRow(slide.rows[i]);
    }
  }

  const banner = document.getElementById("editBanner");
  banner.textContent = "Editing: " + getSlideLabel(slide);
  banner.style.display = "block";

  document.getElementById("saveBtn").textContent = "Update slide";
  document.getElementById("cancelEditBtn").style.display = "inline-block";

  showMessage("", "");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function exitEditMode() {
  editingId = null;

  document.getElementById("editBanner").style.display = "none";
  document.getElementById("saveBtn").textContent = "Save slide";
  document.getElementById("cancelEditBtn").style.display = "none";

  clearForm();
}

function cancelEdit() {
  exitEditMode();
  showMessage("Edit cancelled.", "#555");
}

function getSlideLabel(slide) {
  if (slide.title) {
    return slide.title;
  }

  if (slide.rows && slide.rows.length > 0) {
    for (let i = 0; i < slide.rows.length; i++) {
      if (slide.rows[i].wd) {
        return slide.rows[i].wd;
      }}}

  return "(untitled)";}
function addPreviewParagraph(parent, text, className) {
  const p = document.createElement("p");
  p.textContent = text;
  if (className) {
    p.className = className;
  }
  parent.appendChild(p);}
function addPreviewImage(parent, imageValue) {
  const img = document.createElement("img");
  img.className = "previewImg";
  img.src = imageValue;
  img.alt = "Slide image";

  img.addEventListener("error", function () {
    const note = document.createElement("p");
    note.className = "previewHint";
    note.textContent = "(image could not be loaded)";
    img.replaceWith(note);
  });

  parent.appendChild(img);
}
function getVideoInfo(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return { type: "none" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { type: "none" };
  }

  const host = parsed.hostname.replace(/^www\./, "").replace(/^m\./, "");
  const parts = parsed.pathname.split("/").filter(Boolean);
  let id = "";

  if (host === "youtu.be" && parts.length > 0) {
    id = parts[0];
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") {
      id = parsed.searchParams.get("v") || "";
    } else if (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") {
      id = parts[1] || "";
    }
  }

  if (/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
    return { type: "youtube", id: id };
  }
  if (/\.(mp4|webm|ogg)$/i.test(parsed.pathname)) {
    return { type: "file", url: parsed.href };
  }
  return { type: "link", url: parsed.href };
}

function addPreviewVideo(parent, url) {
  const info = getVideoInfo(url);

  if (info.type === "youtube") {
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + info.id;
    frame.style.width = "100%";
    frame.style.maxWidth = "480px";
    frame.style.aspectRatio = "16 / 9";
    frame.style.border = "0";
    frame.allowFullscreen = true;
    parent.appendChild(frame);
  } else if (info.type === "file") {
    const video = document.createElement("video");
    video.src = info.url;
    video.controls = true;
    video.style.maxWidth = "100%";
    parent.appendChild(video);
  } else if (info.type === "link") {
    const link = document.createElement("a");
    link.href = info.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Open the video";
    parent.appendChild(link);
  } else {
    addPreviewParagraph(parent, "(the video link is not valid)", "previewHint");
  }}
function showPreview(slide, itemElement) {
  const box = document.getElementById("slidePreview");
  box.innerHTML = "";
  const allItems = document.getElementsByClassName("slideItem");
  for (let i = 0; i < allItems.length; i++) {
    allItems[i].classList.remove("selected");
  }
  itemElement.classList.add("selected");

  const card = document.createElement("div");
  card.className = "previewSlide";
  const header = document.createElement("div");
  header.className = "slideHeader";
  header.textContent = getSlideLabel(slide);
  card.appendChild(header);
  const body = document.createElement("div");
  body.className = "slideBody";

  let totalTime = 0;

  if (slide.type === "vq") {
    for (let i = 0; i < slide.rows.length; i++) {
      const row = slide.rows[i];

      const rowBlock = document.createElement("div");
      rowBlock.className = "rowBlock";
      if (row.vd) {
        addPreviewParagraph(rowBlock, row.vd);
      }

      const rowImgs = getRowImages(row);
      for (let k = 0; k < rowImgs.length; k++) {
        addPreviewImage(rowBlock, rowImgs[k]);
      }

      if (row.video) {
        addPreviewVideo(rowBlock, row.video);
      }

      if (row.studyMaterials) {
        addPreviewParagraph(rowBlock, "Study materials: " + row.studyMaterials, "studyMaterials");
      }

      if (row.isQuestion) {
     
        const input = document.createElement("input");
        input.type = "text";
        input.placeholder = "Type your answer";
        input.disabled = true;

        const submit = document.createElement("button");
        submit.type = "button";
        submit.textContent = "Submit";
        submit.disabled = true;

        rowBlock.appendChild(input);
        rowBlock.appendChild(submit);

        addPreviewParagraph(rowBlock, "Admin note: correct answer is \"" + row.answer.split("|").map(function (a) { return a.trim(); }).join("\" or \"") + "\"", "adminNote");
      }

      body.appendChild(rowBlock);
      totalTime = totalTime + Number(row.time);
    }
  } else {
    if (slide.text) {
      addPreviewParagraph(body, slide.text);
    }

    if (slide.vd && slide.vd !== slide.text) {
      addPreviewParagraph(body, slide.vd);
    }

    const slideImgs = getSlideImages(slide);
    for (let k = 0; k < slideImgs.length; k++) {
      addPreviewImage(body, slideImgs[k]);
    }

    if (slide.video) {
      addPreviewVideo(body, slide.video);
    }

    totalTime = Number(slide.time);
  }

  card.appendChild(body);
  const roundedTime = Math.round(totalTime * 100) / 100;

  const footer = document.createElement("div");
  footer.className = "slideFooter";
  footer.textContent = "Time: " + roundedTime + " min";
  card.appendChild(footer);

  box.appendChild(card);
}

function clearPreview() {
  document.getElementById("slidePreview").innerHTML =
    "<span class='previewHint'>No slide selected yet.</span>";
}
function findSlideLabelById(slideId) {
  if (!slideId) {
    return "-";
  }

  for (let i = 0; i < allSlides.length; i++) {
    if (allSlides[i]._id === slideId) {
      return getSlideLabel(allSlides[i]);
    }}
  return "(deleted slide)";
}
function addAnswerCell(row, text, className) {
  const cell = document.createElement("td");
  cell.textContent = text;

  if (className) {
    cell.className = className;
  }

  row.appendChild(cell);}
function loadAnswers() {
  const box = document.getElementById("answersBox");
  const summary = document.getElementById("answersSummary");

  fetch(API_URL + "/api/answers")
    .then(function (response) {
      return response.json();
    })
    .then(function (answers) {
      box.innerHTML = "";

      if (!Array.isArray(answers)) {
        throw new Error("Unexpected reply from the server");
      }
      allAnswers = answers;

      if (answers.length === 0) {
        summary.textContent = "";
        box.textContent = "No answers yet.";
        return;
      }

      let correctCount = 0;

      for (let i = 0; i < answers.length; i++) {
        if (answers[i].isCorrect === true) {
          correctCount = correctCount + 1;
        }
      }

      summary.textContent =
        "Total answers: " + answers.length + "  •  Correct: " + correctCount +
        "  •  Wrong: " + (answers.length - correctCount);

      const table = document.createElement("table");
      table.className = "answersTable";

      const headRow = document.createElement("tr");
      const headings = ["Time", "Slide", "Student's answer", "Correct answer", "Result"];

      for (let i = 0; i < headings.length; i++) {
        const th = document.createElement("th");
        th.textContent = headings[i];
        headRow.appendChild(th);
      }

      const thead = document.createElement("thead");
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement("tbody");

      for (let i = 0; i < answers.length; i++) {
        const answer = answers[i];
        const row = document.createElement("tr");

        let timeText = "-";
        const date = new Date(answer.createdAt);

        if (!Number.isNaN(date.getTime())) {
          timeText = date.toLocaleString();
        }

        addAnswerCell(row, timeText);
        addAnswerCell(row, findSlideLabelById(answer.slideId));
        addAnswerCell(row, answer.studentAnswer);
        addAnswerCell(row, answer.correctAnswer);

        if (answer.isCorrect === true) {
          addAnswerCell(row, "Correct", "answerCorrect");
        } else {
          addAnswerCell(row, "Wrong", "answerWrong");
        }

        tbody.appendChild(row);
      }

      table.appendChild(tbody);
      box.appendChild(table);
    })
    .catch(function () {
      summary.textContent = "";
      box.textContent = "Could not load the answers. Is the backend running?";
    });}
function csvCell(value) {
  let text = String(value === undefined || value === null ? "" : value);

  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  if (/[",\r\n]/.test(text)) {
    text = "\"" + text.replace(/"/g, "\"\"") + "\"";
  }

  return text;}
function downloadAnswersCsv() {
  if (allAnswers.length === 0) {
    alert("There are no answers to download yet.");
    return;
  }

  const lines = [];

  lines.push(["Time", "Slide", "Student's answer", "Correct answer", "Result"].map(csvCell).join(","));

  for (let i = 0; i < allAnswers.length; i++) {
    const answer = allAnswers[i];

    let timeText = "";
    const date = new Date(answer.createdAt);

    if (!Number.isNaN(date.getTime())) {
      timeText = date.toLocaleString();
    }

    const cells = [
      timeText,
      findSlideLabelById(answer.slideId),
      answer.studentAnswer,
      answer.correctAnswer,
      answer.isCorrect === true ? "Correct" : "Wrong"
    ];

    lines.push(cells.map(csvCell).join(","));
  }

  const csvText = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const fileName = "student-answers-" + today.getFullYear() + "-" + month + "-" + day + ".csv";

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);}
function loadSlideList() {
  const listBox = document.getElementById("slideList");

  fetch(API_URL + "/api/slides")
    .then(function (response) {
      return response.json();
    })
    .then(function (slides) {
      listBox.innerHTML = "";
      clearPreview();
      allSlides = slides;
      loadAnswers();

      if (slides.length === 0) {
        listBox.textContent = "No slides yet.";
        return;
      }

      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];

        const item = document.createElement("div");
        item.className = "slideItem";

        const label = document.createElement("span");
        label.className = "slideName";
        label.textContent = (i + 1) + ". " + getSlideLabel(slide) + "  (" + (slide.type || "simple") + ")" +
          (slide.published === false ? "  [DRAFT - hidden from students]" : "");
        if (slide.published === false) {
          label.style.opacity = "0.6";
        }
        label.addEventListener("click", function () {
          showPreview(slide, item);
        });

        const editBtn = document.createElement("button");
        editBtn.className = "secondary small";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", function () {
          startEdit(slide);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "danger";
        deleteBtn.textContent = "Delete";
        deleteBtn.addEventListener("click", function () {
          deleteSlide(slide._id, getSlideLabel(slide));
        });

        const upBtn = document.createElement("button");
        upBtn.className = "secondary small";
        upBtn.textContent = "\u25B2";
        upBtn.title = "Move up";
        upBtn.disabled = i === 0;
        upBtn.addEventListener("click", function () {
          moveSlide(i, -1);
        });

        const downBtn = document.createElement("button");
        downBtn.className = "secondary small";
        downBtn.textContent = "\u25BC";
        downBtn.title = "Move down";
        downBtn.disabled = i === slides.length - 1;
        downBtn.addEventListener("click", function () {
          moveSlide(i, 1);
        });

        const isDraft = slide.published === false;
        const publishBtn = document.createElement("button");
        publishBtn.className = "secondary small";
        publishBtn.textContent = isDraft ? "Show" : "Hide";
        publishBtn.title = isDraft ? "Make this slide visible to students" : "Hide this slide from students (keep it as a draft)";
        publishBtn.addEventListener("click", function () {
          setPublished(slide, isDraft);
        });

        const actions = document.createElement("div");
        actions.className = "slideActions";
        actions.appendChild(publishBtn);
        actions.appendChild(upBtn);
        actions.appendChild(downBtn);
        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        item.appendChild(label);
        item.appendChild(actions);
        listBox.appendChild(item);
      }
    })
    .catch(function () {
      listBox.textContent = "Could not load slides. Is the backend running?";
    });}
function moveSlide(index, direction) {
  const target = index + direction;

  if (target < 0 || target >= allSlides.length) {
    return;
  }

  const ids = allSlides.map(function (s) {
    return s._id;
  });
  const moved = ids[index];
  ids[index] = ids[target];
  ids[target] = moved;

  showMessage("Saving the new order...", "#555");

  fetch(API_URL + "/api/slides-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids: ids })
  })
    .then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          throw new Error(data.message || "Could not save the order.");
        }
      });
    })
    .then(function () {
      showMessage("Order saved.", "green");
      loadSlideList();
    })
    .catch(function (error) {
      showMessage(error.message, "red");
    });}
function downloadSlidesBackup() {
  const status = document.getElementById("backupStatus");
  const button = document.getElementById("downloadBackupBtn");

  status.textContent = "Preparing the backup... (the server may take up to a minute to wake up)";
  button.disabled = true;

  fetch(API_URL + "/api/slides")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("The server answered with status " + response.status + ".");
      }
      return response.json();
    })
    .then(function (slides) {
      if (!Array.isArray(slides) || slides.length === 0) {
        throw new Error("There are no slides to back up.");
      }

      const backup = {
        app: "LLEF slide app",
        exportedAt: new Date().toISOString(),
        slideCount: slides.length,
        slides: slides
      };

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const today = new Date();
      const month = String(today.getMonth() + 1).padStart(2, "0");
      const day = String(today.getDate()).padStart(2, "0");
      const fileName = "llef-slides-backup-" + today.getFullYear() + "-" + month + "-" + day + ".json";

      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      status.textContent = "Backup saved: " + fileName + " (" + slides.length + " slides).";
    })
    .catch(function (error) {
      status.textContent = "Could not make the backup. " + error.message;
    })
    .then(function () {
      button.disabled = false;
    });}
function cleanSlideForRestore(slide) {
  const copy = JSON.parse(JSON.stringify(slide));

  delete copy._id;
  delete copy.__v;
  delete copy.order;
  delete copy.createdAt;
  delete copy.updatedAt;

  if (Array.isArray(copy.rows)) {
    copy.rows = copy.rows.map(function (row) {
      delete row._id;
      return row;
    });
  }

  return copy;
}
async function readServerReply(response) {
  const text = await response.text();
  let data = null;

  try {
    data = JSON.parse(text);
  } catch (e) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data && data.message ? data.message : "the server answered with status " + response.status);
  }

  return data;
}

async function restoreSlidesFromBackup(file) {
  const status = document.getElementById("backupStatus");
  const downloadBtn = document.getElementById("downloadBackupBtn");
  const restoreBtn = document.getElementById("restoreBackupBtn");

  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch (e) {
    status.textContent = "This file is not a valid backup (it could not be read as JSON).";
    return;
  }

  if (!backup || !Array.isArray(backup.slides) || backup.slides.length === 0) {
    status.textContent = "This file has no slides in it, so nothing was changed.";
    return;
  }

  for (let i = 0; i < backup.slides.length; i++) {
    const s = backup.slides[i];
    if (!s || (s.type !== "simple" && s.type !== "vq") || typeof s.title !== "string") {
      status.textContent = "Slide " + (i + 1) + " in this file looks wrong, so nothing was changed.";
      return;
    }
  }

  const sure = confirm(
    "Restore " + backup.slides.length + " slides from this backup?\n\n" +
    "The slides now on the server will be REPLACED by the slides in the file.\n" +
    "Tip: download a fresh backup first if you are not sure."
  );
  if (!sure) {
    status.textContent = "Restore cancelled. Nothing was changed.";
    return;
  }

  downloadBtn.disabled = true;
  restoreBtn.disabled = true;

  try {
    status.textContent = "Reading the slides now on the server... (the server may take up to a minute to wake up)";

    const currentResponse = await fetch(API_URL + "/api/slides");
    const currentSlides = await readServerReply(currentResponse);
    const oldIds = (Array.isArray(currentSlides) ? currentSlides : []).map(function (s) {
      return s._id;
    });
    for (let i = 0; i < backup.slides.length; i++) {
      status.textContent = "Adding slide " + (i + 1) + " of " + backup.slides.length + "...";

      try {
        const response = await fetch(API_URL + "/api/slides", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanSlideForRestore(backup.slides[i]))
        });
        await readServerReply(response);
      } catch (error) {
        status.textContent = "Restore stopped at slide " + (i + 1) + " (\"" + backup.slides[i].title + "\"): " + error.message +
          ". The old slides were NOT deleted. " + i + " slide(s) from the backup were already added, " +
          "so you may now see some copies. Delete the copies, then try again.";
        loadSlideList();
        return;}}
    let failedDeletes = 0;
    for (let i = 0; i < oldIds.length; i++) {
      status.textContent = "Removing the old slides... " + (i + 1) + " of " + oldIds.length;

      try {
        const response = await fetch(API_URL + "/api/slides/" + oldIds[i], { method: "DELETE" });
        await readServerReply(response);
      } catch (error) {
        failedDeletes = failedDeletes + 1;
      }
    }

    if (failedDeletes > 0) {
      status.textContent = "Restored " + backup.slides.length + " slides, but " + failedDeletes +
        " old slide(s) could not be deleted. Please delete them by hand.";
    } else {
      status.textContent = "Done. Restored " + backup.slides.length + " slides from the backup.";
    }

    exitEditMode();
    loadSlideList();
  } catch (error) {
    status.textContent = "Could not restore: " + error.message + ". Nothing was deleted.";
  } finally {
    downloadBtn.disabled = false;
    restoreBtn.disabled = false;}}
function setPublished(slide, value) {
  showMessage("Saving... (the server may take up to a minute to wake up)", "#555");

  fetch(API_URL + "/api/slides/" + slide._id + "/published", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ published: value })
  })
    .then(function (response) {
      return response.json().then(function (data) {
        if (!response.ok) {
          throw new Error(data.message || "Could not change the slide.");
        }
      });
    })
    .then(function () {
      showMessage(value ? "The slide is now visible to students." : "The slide is now hidden from students (draft).", "green");
      loadSlideList();
    })
    .catch(function (error) {
      showMessage("Could not change the slide: " + error.message, "red");
    });
}
function deleteSlide(id, name) {
  const sure = confirm("Delete the slide \"" + name + "\"?");
  if (!sure) {
    return;
  }

  showMessage("Deleting... (the server may take up to a minute to wake up)", "#555");

  fetch(API_URL + "/api/slides/" + id, {
    method: "DELETE"
  })
    .then(function (response) {
      return response.text().then(function (text) {
        let data = null;

        try {
          data = JSON.parse(text);
        } catch (e) {
          data = null;
        }

        if (!response.ok) {
          const reason = data && data.message
            ? data.message
            : "the server answered with status " + response.status;
          throw new Error(reason);
        }

        if (data === null) {
          throw new Error("the server sent an unexpected reply (status " + response.status + "). It may still be starting up, please wait a minute and try again");
        }

        return data;
      });
    })
    .then(function () {
      if (id === editingId) {
        exitEditMode();
      }
      showMessage("Slide deleted.", "green");
      loadSlideList();
    })
    .catch(function (error) {
      console.log("Delete error:", error);
      showMessage("Could not delete the slide: " + error.message, "red");
    });
}

document.getElementById("slideType").addEventListener("change", toggleFields);
document.getElementById("addRowBtn").addEventListener("click", function () {
  addRow();
});

document.getElementById("saveBtn").addEventListener("click", saveSlide);
document.getElementById("cancelEditBtn").addEventListener("click", cancelEdit);
document.getElementById("refreshAnswersBtn").addEventListener("click", loadAnswers);
document.getElementById("downloadCsvBtn").addEventListener("click", downloadAnswersCsv);
document.getElementById("downloadBackupBtn").addEventListener("click", downloadSlidesBackup);
document.getElementById("restoreBackupBtn").addEventListener("click", function () {
  document.getElementById("restoreFileInput").click();
});
document.getElementById("restoreFileInput").addEventListener("change", function (event) {
  const file = event.target.files[0];
  event.target.value = "";

  if (file) {
    restoreSlidesFromBackup(file);
  }
});
mountSimplePicker("");
toggleFields();
loadSlideList();