window.FlowAutomationSelectors = {
  promptInput: [
    "#PINHOLE_TEXT_AREA_ELEMENT_ID",
    "textarea[placeholder*='prompt' i]",
    "textarea[aria-label*='prompt' i]",
    "textarea",
    "[contenteditable='true'][role='textbox']",
    "[contenteditable='true']",
    "[role='textbox']"
  ],
  submitButton: [
    "button[type='submit']",
    "button[aria-label*='generate' i]",
    "button[aria-label*='create' i]",
    "button[aria-label*='send' i]"
  ],
  modeButtons: {
    text_to_image: [
      "text to image",
      "image",
      "이미지"
    ],
    text_to_video: [
      "text to video",
      "video",
      "비디오"
    ],
    download: [
      "download",
      "다운로드"
    ]
  },
  submitButtonTexts: [
    "generate",
    "create",
    "send",
    "submit",
    "생성",
    "만들기"
  ]
};
