import type { Language } from './language';

/**
 * English is the source of truth for message keys. The Vietnamese dictionary
 * must implement every key, so adding a new string without a translation is a
 * type error.
 */
const en = {
  'app.documentTitle': 'Music Note Trainer',
  'app.brandHome': 'Music Note Trainer home',
  'app.loading': 'Loading Music Note Trainer…',

  'nav.main': 'Main navigation',
  'nav.practice': 'Practice',
  'nav.progress': 'Progress',
  'nav.settings': 'Settings',
  'nav.sessionActiveHint': 'Finish or quit your session first',
  'nav.skipToContent': 'Skip to content',

  'common.cancel': 'Cancel',
  'common.working': 'Working…',

  'clef.treble': 'Treble',
  'clef.bass': 'Bass',
  'clef.both': 'Both',
  'clef.label.treble': 'Treble clef',
  'clef.label.bass': 'Bass clef',

  'answerMode.multipleChoice': 'Multiple choice',
  'answerMode.keyboard': 'Keyboard input',

  'questionCount.unlimited': 'Unlimited',

  'rangePreset.staff': 'Within staff',
  'rangePreset.oneLedger': 'Staff + 1 ledger line',
  'rangePreset.twoLedger': 'Staff + 2 ledger lines',

  'practice.title': 'Practice',
  'practice.subtitle': 'Identify the note on the staff without counting lines.',
  'practice.today': 'Today',
  'practice.noPracticeYet': 'No practice yet',
  'practice.todaySummary.one': '{questions} question · {accuracy}% correct',
  'practice.todaySummary.other': '{questions} questions · {accuracy}% correct',
  'practice.sessions.one': '{count} session',
  'practice.sessions.other': '{count} sessions',
  'practice.setupTitle': 'Set up your session',
  'practice.setupSubtitle': 'Untimed practice. Change anything below before you start.',
  'practice.clef': 'Clef',
  'practice.noteRange': 'Note range',
  'practice.lowestNote': 'Lowest note',
  'practice.highestNote': 'Highest note',
  'practice.rangeHint': 'Defaults to notes within the five lines and four spaces.',
  'practice.questions': 'Questions',
  'practice.answerMode': 'Answer mode',
  'practice.modeHintKeyboard':
    'Type the note with its octave (e.g. A4), or pick a letter and octave below.',
  'practice.modeHintMultipleChoice': 'Choose the full note name, including the octave.',
  'practice.start': 'Start practice',
  'practice.footerHint': 'Press A–G to answer, Enter for the next question.',
  'practice.weakFocus': 'Weak-note focus active',
  'practice.weakFocus.one': '{count} targeted note from your history.',
  'practice.weakFocus.other': '{count} targeted notes from your history.',
  'practice.clear': 'Clear',
  'practice.rangeEmpty': 'The selected range does not contain any notes.',

  'session.answeredProgress': '{answered} / {total} answered',
  'session.answeredUnlimited': '{answered} answered',
  'session.quit': 'Quit',
  'session.finish': 'Finish',
  'session.question': 'Which note is this?',
  'session.answerOption': 'Answer {letter}',
  'session.answerChoices': 'Answer choices',
  'session.answerExample': 'Include the octave, e.g. A4.',
  'session.letterOption': 'Note letter {letter}',
  'session.octaveOption': 'Octave {octave}',
  'session.letterGroup': 'Note letters',
  'session.octaveGroup': 'Octaves',
  'session.noteLetterLabel': 'Note name and octave, for example A4',
  'session.correct': '✓ Correct',
  'session.wrong': '✗ Not quite',
  'session.correctDetail': 'That is {note}.',
  'session.correctAnswer': 'Correct answer: {note}.',
  'session.next': 'Next question',
  'session.seeSummary': 'See summary',
  'session.progressLabel': 'Session progress: {answered} of {total}',
  'session.progressLabelUnlimited': 'Session progress: {answered} answered',
  'session.quitTitle': 'Quit this session?',
  'session.quitMessage':
    'Progress in this session will be discarded. Completed sessions already saved are kept.',
  'session.quitConfirm': 'Quit session',

  'summary.complete': 'Session complete',
  'summary.accuracyCaption.one': 'accuracy over {count} question',
  'summary.accuracyCaption.other': 'accuracy over {count} questions',
  'summary.correct': 'Correct',
  'summary.avgResponse': 'Avg. response',
  'summary.longestStreak': 'Longest streak',
  'summary.mode': 'Mode',
  'summary.review.one': 'Review {count} missed question',
  'summary.review.other': 'Review {count} missed questions',
  'summary.clefYouAnswered': '{clef} · you answered {answer}',
  'summary.practiceAgain': 'Practice again',
  'summary.backToSetup': 'Back to setup',
  'summary.viewProgress': 'View progress',
  'summary.saveError': 'This session could not be saved to local storage.',

  'progress.title': 'Progress',
  'progress.subtitle': 'Everything is stored on this device. No account needed.',
  'progress.emptyTitle': 'No sessions yet',
  'progress.emptyDesc':
    'Complete a practice session to see accuracy, speed, and note-by-note results.',
  'progress.startFirst': 'Start your first session',
  'progress.sessions': 'Sessions',
  'progress.questions': 'Questions',
  'progress.accuracy': 'Accuracy',
  'progress.avgResponse': 'Avg. response',
  'progress.weakTitle': 'Weak notes',
  'progress.weakDesc': 'Only notes with at least 5 attempts are considered.',
  'progress.weakMeta': '{clef} · {correct}/{attempts} correct ({percent}%)',
  'progress.practiceWeak': 'Practice weak notes',
  'progress.recentTitle': 'Recent sessions',
  'progress.sessionDetail.one': '{count} question · {clef} · {mode}',
  'progress.sessionDetail.other': '{count} questions · {clef} · {mode}',
  'progress.accuracyByNote': 'Accuracy by note',
  'progress.noteCount.one': '{count} note',
  'progress.noteCount.other': '{count} notes',
  'progress.tableNote': 'Note',
  'progress.tableClef': 'Clef',
  'progress.tableAttempts': 'Attempts',
  'progress.tableAccuracy': 'Accuracy',
  'progress.tableAvgTime': 'Avg. time',

  'settings.title': 'Settings',
  'settings.subtitle': 'Preferences and local data. Everything stays on this device.',
  'settings.appearance': 'Appearance',
  'settings.language': 'Language',
  'settings.theme': 'Theme',
  'theme.system': 'System',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'settings.reduceMotion': 'Reduce motion',
  'settings.reduceMotionHint': 'Turn off transitions and animations.',
  'settings.noteSound': 'Note sound',
  'settings.noteSoundHint': 'Sound played when you tap the note.',
  'noteSound.piano': 'Piano samples',
  'noteSound.synth': 'Synth',
  'settings.sampleCredit':
    'Piano samples: TEDAgame, “88 piano keys, long reverb” (Freesound, public domain).',
  'settings.sound': 'Sound feedback',
  'settings.soundHint': 'Play a short tone after each answer.',
  'settings.defaultsTitle': 'Practice defaults',
  'settings.defaultsDesc':
    'Used when you open the app. Starting a session also remembers its setup.',
  'settings.installTitle': 'Install app',
  'settings.installDesc': 'Install once, then practice offline from your home screen.',
  'settings.installButton': 'Install Music Note Trainer',
  'settings.installIos':
    'iPhone / iPad: open this page in Safari, tap Share, then “Add to Home Screen”.',
  'settings.installDesktop':
    'Desktop / Android: use the install button in the browser address bar if available.',
  'settings.dataTitle': 'Practice data',
  'settings.dataDesc': 'Export a backup or move your history to another device.',
  'settings.export': 'Export JSON',
  'settings.exporting': 'Exporting…',
  'settings.import': 'Import JSON',
  'settings.importHint':
    'Importing validates the file first, then replaces all local data after confirmation.',
  'settings.reset': 'Reset all local data',
  'settings.aboutTitle': 'About',
  'settings.aboutBody':
    'Music Note Trainer v1.1. Note recognition practice for treble and bass clef. Notation is rendered with VexFlow; practice data is stored in IndexedDB on this device.',
  'settings.exported': 'Exported {sessions} sessions and {answers} answers.',
  'settings.exportFailed': 'Export failed. Local data was not changed.',
  'settings.importRejected': 'Import rejected',
  'settings.importTooLarge': 'The file is too large to be a valid export.',
  'settings.importInvalidJson': 'The selected file is not valid JSON.',
  'settings.importDone': 'Import complete. Local data was replaced.',
  'settings.resetDone': 'All local practice data and settings were reset.',
  'settings.replaceTitle': 'Replace all local data?',
  'settings.replaceMessage':
    'This import contains {sessions} sessions and {answers} answered questions. They will replace all current sessions and settings on this device.',
  'settings.replaceConfirm': 'Replace data',
  'settings.resetTitle': 'Reset all local data?',
  'settings.resetMessage':
    'This permanently deletes every saved session, answer, and setting on this device. Export a backup first if you want to keep your history.',
  'settings.resetConfirm': 'Delete everything',

  'staff.label': 'Musical note to identify on the {clef} staff',
  'staff.playNote': 'Play {note}',
  'staff.tapHint': 'Tap the note to hear it.',

  'pwa.offlineReady': 'Ready to work offline.',
  'pwa.newVersion': 'A new version is ready. Reload to update.',
  'pwa.reload': 'Reload',
  'pwa.dismiss': 'Dismiss',
} as const;

export type MessageKey = keyof typeof en;
export type MessageVars = Record<string, string | number>;

const vi: Record<MessageKey, string> = {
  'app.documentTitle': 'Music Note Trainer – Luyện đọc nốt nhạc',
  'app.brandHome': 'Trang chủ Music Note Trainer',
  'app.loading': 'Đang tải Music Note Trainer…',

  'nav.main': 'Điều hướng chính',
  'nav.practice': 'Luyện tập',
  'nav.progress': 'Tiến độ',
  'nav.settings': 'Cài đặt',
  'nav.sessionActiveHint': 'Hãy hoàn thành hoặc thoát phiên luyện tập trước',
  'nav.skipToContent': 'Chuyển đến nội dung',

  'common.cancel': 'Huỷ',
  'common.working': 'Đang xử lý…',

  'clef.treble': 'Khoá Sol',
  'clef.bass': 'Khoá Fa',
  'clef.both': 'Cả hai',
  'clef.label.treble': 'Khoá Sol',
  'clef.label.bass': 'Khoá Fa',

  'answerMode.multipleChoice': 'Trắc nghiệm',
  'answerMode.keyboard': 'Nhập bằng bàn phím',

  'questionCount.unlimited': 'Không giới hạn',

  'rangePreset.staff': 'Trong khuông',
  'rangePreset.oneLedger': 'Khuông + 1 dòng phụ',
  'rangePreset.twoLedger': 'Khuông + 2 dòng phụ',

  'practice.title': 'Luyện tập',
  'practice.subtitle': 'Nhận diện nốt trên khuông nhạc mà không cần đếm từng dòng.',
  'practice.today': 'Hôm nay',
  'practice.noPracticeYet': 'Chưa luyện tập',
  'practice.todaySummary.one': '{questions} câu · {accuracy}% đúng',
  'practice.todaySummary.other': '{questions} câu · {accuracy}% đúng',
  'practice.sessions.one': '{count} phiên',
  'practice.sessions.other': '{count} phiên',
  'practice.setupTitle': 'Thiết lập phiên luyện tập',
  'practice.setupSubtitle':
    'Luyện tập không giới hạn thời gian. Thay đổi tuỳ ý trước khi bắt đầu.',
  'practice.clef': 'Khoá nhạc',
  'practice.noteRange': 'Phạm vi nốt',
  'practice.lowestNote': 'Nốt thấp nhất',
  'practice.highestNote': 'Nốt cao nhất',
  'practice.rangeHint': 'Mặc định là các nốt trong 5 dòng và 4 khe của khuông.',
  'practice.questions': 'Số câu hỏi',
  'practice.answerMode': 'Cách trả lời',
  'practice.modeHintKeyboard':
    'Gõ tên nốt kèm cao độ (ví dụ A4), hoặc chọn chữ cái và cao độ bên dưới.',
  'practice.modeHintMultipleChoice': 'Chọn tên nốt đầy đủ, bao gồm cao độ.',
  'practice.start': 'Bắt đầu luyện tập',
  'practice.footerHint': 'Nhấn A–G để trả lời, Enter để sang câu tiếp theo.',
  'practice.weakFocus': 'Đang tập trung vào nốt yếu',
  'practice.weakFocus.one': '{count} nốt mục tiêu từ lịch sử của bạn.',
  'practice.weakFocus.other': '{count} nốt mục tiêu từ lịch sử của bạn.',
  'practice.clear': 'Bỏ chọn',
  'practice.rangeEmpty': 'Phạm vi đã chọn không có nốt nào.',

  'session.answeredProgress': 'Đã trả lời {answered}/{total}',
  'session.answeredUnlimited': 'Đã trả lời {answered}',
  'session.quit': 'Thoát',
  'session.finish': 'Kết thúc',
  'session.question': 'Đây là nốt nào?',
  'session.answerOption': 'Trả lời {letter}',
  'session.answerChoices': 'Các lựa chọn trả lời',
  'session.answerExample': 'Bao gồm cao độ, ví dụ A4.',
  'session.letterOption': 'Chữ cái nốt {letter}',
  'session.octaveOption': 'Cao độ {octave}',
  'session.letterGroup': 'Chữ cái nốt',
  'session.octaveGroup': 'Cao độ',
  'session.noteLetterLabel': 'Tên nốt và cao độ, ví dụ A4',
  'session.correct': '✓ Chính xác',
  'session.wrong': '✗ Chưa đúng',
  'session.correctDetail': 'Đó là nốt {note}.',
  'session.correctAnswer': 'Đáp án đúng: {note}.',
  'session.next': 'Câu tiếp theo',
  'session.seeSummary': 'Xem tổng kết',
  'session.progressLabel': 'Tiến độ phiên: {answered}/{total}',
  'session.progressLabelUnlimited': 'Tiến độ phiên: đã trả lời {answered}',
  'session.quitTitle': 'Thoát phiên luyện tập?',
  'session.quitMessage':
    'Tiến độ của phiên này sẽ bị huỷ. Các phiên đã lưu hoàn chỉnh vẫn được giữ lại.',
  'session.quitConfirm': 'Thoát phiên',

  'summary.complete': 'Hoàn thành phiên',
  'summary.accuracyCaption.one': 'độ chính xác trên {count} câu',
  'summary.accuracyCaption.other': 'độ chính xác trên {count} câu',
  'summary.correct': 'Đúng',
  'summary.avgResponse': 'Thời gian TB',
  'summary.longestStreak': 'Chuỗi đúng dài nhất',
  'summary.mode': 'Cách trả lời',
  'summary.review.one': 'Xem lại {count} câu sai',
  'summary.review.other': 'Xem lại {count} câu sai',
  'summary.clefYouAnswered': '{clef} · bạn đã trả lời {answer}',
  'summary.practiceAgain': 'Luyện lại',
  'summary.backToSetup': 'Về thiết lập',
  'summary.viewProgress': 'Xem tiến độ',
  'summary.saveError': 'Không thể lưu phiên này vào bộ nhớ thiết bị.',

  'progress.title': 'Tiến độ',
  'progress.subtitle': 'Mọi dữ liệu được lưu trên thiết bị này. Không cần tài khoản.',
  'progress.emptyTitle': 'Chưa có phiên nào',
  'progress.emptyDesc':
    'Hoàn thành một phiên luyện tập để xem độ chính xác, tốc độ và kết quả từng nốt.',
  'progress.startFirst': 'Bắt đầu phiên đầu tiên',
  'progress.sessions': 'Số phiên',
  'progress.questions': 'Số câu',
  'progress.accuracy': 'Độ chính xác',
  'progress.avgResponse': 'Thời gian TB',
  'progress.weakTitle': 'Nốt yếu',
  'progress.weakDesc': 'Chỉ xét các nốt có ít nhất 5 lần trả lời.',
  'progress.weakMeta': '{clef} · đúng {correct}/{attempts} ({percent}%)',
  'progress.practiceWeak': 'Luyện nốt yếu',
  'progress.recentTitle': 'Phiên gần đây',
  'progress.sessionDetail.one': '{count} câu · {clef} · {mode}',
  'progress.sessionDetail.other': '{count} câu · {clef} · {mode}',
  'progress.accuracyByNote': 'Độ chính xác theo nốt',
  'progress.noteCount.one': '{count} nốt',
  'progress.noteCount.other': '{count} nốt',
  'progress.tableNote': 'Nốt',
  'progress.tableClef': 'Khoá',
  'progress.tableAttempts': 'Số lần',
  'progress.tableAccuracy': 'Độ chính xác',
  'progress.tableAvgTime': 'Thời gian TB',

  'settings.title': 'Cài đặt',
  'settings.subtitle': 'Tuỳ chọn và dữ liệu cục bộ. Mọi thứ ở lại trên thiết bị này.',
  'settings.appearance': 'Giao diện',
  'settings.language': 'Ngôn ngữ',
  'settings.theme': 'Chủ đề',
  'theme.system': 'Hệ thống',
  'theme.light': 'Sáng',
  'theme.dark': 'Tối',
  'settings.reduceMotion': 'Giảm chuyển động',
  'settings.reduceMotionHint': 'Tắt hiệu ứng chuyển động và hoạt ảnh.',
  'settings.noteSound': 'Âm thanh nốt',
  'settings.noteSoundHint': 'Âm thanh phát khi bạn chạm vào nốt.',
  'noteSound.piano': 'Piano mẫu',
  'noteSound.synth': 'Tổng hợp',
  'settings.sampleCredit':
    'Mẫu piano: TEDAgame, “88 piano keys, long reverb” (Freesound, phạm vi công cộng).',
  'settings.sound': 'Âm thanh phản hồi',
  'settings.soundHint': 'Phát âm ngắn sau mỗi câu trả lời.',
  'settings.defaultsTitle': 'Thiết lập luyện tập mặc định',
  'settings.defaultsDesc':
    'Dùng khi bạn mở ứng dụng. Mỗi phiên bắt đầu cũng được ghi nhớ làm mặc định.',
  'settings.installTitle': 'Cài ứng dụng',
  'settings.installDesc': 'Cài một lần, sau đó luyện tập offline từ màn hình chính.',
  'settings.installButton': 'Cài Music Note Trainer',
  'settings.installIos':
    'iPhone / iPad: mở trang này trong Safari, nhấn Chia sẻ rồi chọn “Thêm vào MH chính”.',
  'settings.installDesktop':
    'Máy tính / Android: dùng nút cài đặt trên thanh địa chỉ trình duyệt nếu có.',
  'settings.dataTitle': 'Dữ liệu luyện tập',
  'settings.dataDesc': 'Xuất bản sao lưu hoặc chuyển lịch sử sang thiết bị khác.',
  'settings.export': 'Xuất JSON',
  'settings.exporting': 'Đang xuất…',
  'settings.import': 'Nhập JSON',
  'settings.importHint':
    'Tệp sẽ được kiểm tra trước, sau đó thay thế toàn bộ dữ liệu cục bộ sau khi bạn xác nhận.',
  'settings.reset': 'Xoá toàn bộ dữ liệu',
  'settings.aboutTitle': 'Giới thiệu',
  'settings.aboutBody':
    'Music Note Trainer v1.1. Luyện nhận diện nốt cho khoá Sol và khoá Fa. Ký nhạc được vẽ bằng VexFlow; dữ liệu luyện tập được lưu trong IndexedDB trên thiết bị này.',
  'settings.exported': 'Đã xuất {sessions} phiên và {answers} câu trả lời.',
  'settings.exportFailed': 'Xuất thất bại. Dữ liệu cục bộ không thay đổi.',
  'settings.importRejected': 'Tệp không hợp lệ',
  'settings.importTooLarge': 'Tệp quá lớn để là bản xuất hợp lệ.',
  'settings.importInvalidJson': 'Tệp đã chọn không phải JSON hợp lệ.',
  'settings.importDone': 'Nhập hoàn tất. Dữ liệu cục bộ đã được thay thế.',
  'settings.resetDone': 'Đã xoá toàn bộ dữ liệu luyện tập và cài đặt cục bộ.',
  'settings.replaceTitle': 'Thay thế toàn bộ dữ liệu?',
  'settings.replaceMessage':
    'Tệp này chứa {sessions} phiên và {answers} câu trả lời. Nội dung sẽ thay thế toàn bộ phiên và cài đặt hiện có trên thiết bị này.',
  'settings.replaceConfirm': 'Thay thế dữ liệu',
  'settings.resetTitle': 'Xoá toàn bộ dữ liệu?',
  'settings.resetMessage':
    'Thao tác này xoá vĩnh viễn mọi phiên, câu trả lời và cài đặt đã lưu trên thiết bị. Hãy xuất bản sao lưu trước nếu muốn giữ lịch sử.',
  'settings.resetConfirm': 'Xoá tất cả',

  'staff.label': 'Nốt nhạc cần nhận diện trên khuông {clef}',
  'staff.playNote': 'Nghe nốt {note}',
  'staff.tapHint': 'Chạm vào nốt để nghe.',

  'pwa.offlineReady': 'Sẵn sàng hoạt động offline.',
  'pwa.newVersion': 'Đã có phiên bản mới. Tải lại để cập nhật.',
  'pwa.reload': 'Tải lại',
  'pwa.dismiss': 'Đóng',
};

export const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, vi };

function formatMessage(template: string, vars?: MessageVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

export function translate(language: Language, key: MessageKey, vars?: MessageVars): string {
  return formatMessage(MESSAGES[language][key], vars);
}

export function translatePlural(
  language: Language,
  baseKey: string,
  count: number,
  vars?: MessageVars,
): string {
  const suffix = count === 1 ? 'one' : 'other';
  const key = `${baseKey}.${suffix}` as MessageKey;
  return translate(language, key, { count, ...vars });
}
