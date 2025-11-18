/**
 * Obsidian 脚本辅助库 - 提供创建文件、编辑模式控制等工具
 * 放在 Scripts/ 目录下，通过 Templater 调用
 */

function main(target) {
  const dv = app.plugins.plugins.dataview.api;
  const tp = app.plugins.plugins['templater-obsidian'].templater.current_functions_object;

  // 挂载基础对象
  target.app = app;
  target.dv = dv;
  target.tp = tp;

  // 当前页面信息
  target.page = dv.page(tp.file.path(true));
  target.file = target.page.file;
  target.view = app.workspace.activeLeaf.view;

  // 工具函数：延时
  target.sleep = async function (ms) {
    await new Promise(resolve => setTimeout(resolve, ms));
  };

  /**
   * 从模板创建新笔记
   * @param {string} templatePath - 模板文件路径（如 "Templates/todo.md"）
   * @param {string} newNoteName - 新文件名（不带扩展名）
   * @param {string} destinationFolder - 目标文件夹路径（如 "/Notes/"），默认为当前文件夹
   * @param {boolean} openNewNote - 是否打开新文件（true: 打开；false: 不打开）
   * @returns {string} 返回链接或空字符串
   */
  target.createFromTemplate = async function (templatePath, newNoteName, destinationFolder, openNewNote) {
    // 默认目标文件夹为当前文件所在文件夹
    destinationFolder = destinationFolder || tp.file.folder(true);

    // 获取目标文件夹对象
    const folder = app.vault.getAbstractFileByPath(destinationFolder);
    if (!folder || !(folder instanceof TFolder)) {
      console.error("❌ 无效的目标文件夹:", destinationFolder);
      throw new Error(`目标文件夹不存在或不是文件夹: ${destinationFolder}`);
    }

    // 查找模板文件
    const templateFile = tp.file.find_tfile(templatePath);
    if (!templateFile) {
      console.error("❌ 模板文件未找到:", templatePath);
      throw new Error(`模板文件不存在: ${templatePath}`);
    }

    try {
      // 创建新文件并选择是否打开
      await tp.file.create_new(templateFile, newNoteName, openNewNote, folder);

      console.log(`✅ 成功创建文件: ${newNoteName}.md 在 ${destinationFolder}`);

      return openNewNote ? '' : `[[${newNoteName}]]`;
    } catch (err) {
      console.error("❌ 创建文件失败:", err);
      throw err;
    }
  };

  /**
   * 判断当前是否处于编辑模式
   * @returns {boolean}
   */
  target.isEditMode = function () {
    const state = app.workspace.activeLeaf.getViewState();
    return state?.state?.mode === 'source';
  };

  /**
   * 设置编辑/预览模式
   * @param {boolean} canEdit - true: 编辑模式；false: 预览模式
   */
  target.setEditMode = function (canEdit) {
    const state = app.workspace.activeLeaf.getViewState();
    state.state.mode = canEdit ? 'source' : 'preview';
    app.workspace.activeLeaf.setViewState(state);
    if (canEdit && target.view.editor) {
      target.view.editor.focus();
    }
  };

  /**
   * 读取指定文件内容
   * @param {string} [path] - 可选路径，默认为当前文件
   * @returns {Promise<string>}
   */
  target.getContents = async function (path) {
    const file = app.vault.getAbstractFileByPath(path || target.tp.file.path(true));
    if (!file) throw new Error("文件不存在");
    return app.vault.read(file);
  };

  /**
   * 写入文件内容
   * @param {string} contents - 新内容
   * @param {string} [path] - 可选路径，默认为当前文件
   * @returns {Promise<void>}
   */
  target.setContents = async function (contents, path) {
    const file = app.vault.getAbstractFileByPath(path || target.tp.file.path(true));
    if (!file) throw new Error("文件不存在");
    return app.vault.modify(file, contents);
  };

  /**
   * 获取当前光标所在行的内容（仅编辑模式有效）
   * @returns {string|false}
   */
  target.getCurrentLine = function () {
    if (!target.isEditMode()) return false;
    const line = target.view.editor.getCursor().line;
    return target.view.editor.getLine(line);
  };

  /**
   * 设置当前行内容（仅编辑模式有效）
   * @param {string} newContent
   * @returns {boolean}
   */
  target.setCurrentLine = function (newContent) {
    if (!target.isEditMode()) return false;
    const line = target.view.editor.getCursor().line;
    target.view.editor.setLine(line, newContent);
    target.view.editor.setCursor({ line, ch: newContent.length });
    return true;
  };

  /**
   * 跳转到指定文件（打开它）
   * @param {string} path
   * @returns {Promise<void>}
   */
  target.goToFile = async function (path) {
    const file = app.vault.getAbstractFileByPath(path);
    if (!file) {
      console.error("文件不存在:", path);
      return;
    }
    if (path !== target.file.path) {
      await app.workspace.getLeaf(false).openFile(file);
    }
  };
}

// 导出函数
module.exports = main;