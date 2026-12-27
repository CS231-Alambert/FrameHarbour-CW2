/* FrameHarbour gallery front end.
 *
 * Bootstrap 5 + jQuery, following the Lab 9 sample app structure.
 * API contract (CW1 design):
 *   IUPS  POST   /assets
 *   RAI   GET    /assets?eventID={eventID}
 *   RIPS  GET    /assets/{id}          X-Event-ID
 *   UIPS  PUT    /assets/{id}          X-Event-ID
 *   DIPS  DELETE /assets/{id}          X-Event-ID
 */
(function ($) {
  'use strict';

  var CFG = window.FRAMEHARBOUR_CONFIG || {};
  var PAGE_SIZE = Number(CFG.pageSize) || 6;
  var MAX_IMAGE_BYTES = 20 * 1024 * 1024;
  var THUMBNAIL_MAX_EDGE = 720;
  var THUMBNAIL_QUALITY = 0.78;

  var state = {
    eventId: null,
    assets: [],
    selectedIds: new Set(),
    activeId: null,
    filter: 'all',
    sort: 'newest',
    view: 'grid',
    selectMode: false,
    loading: false,
    visibleCount: PAGE_SIZE,
    currentDetail: null,
    historyEvents: [],
    historyLoadedId: null,
    historyLoadingId: null,
    historyError: ''
  };

  var $el = {};
  var loadSeq = 0;
  var historySeq = 0;
  var historyWarned = false;

  function isClientView() {
    try { return new URLSearchParams(location.search).get('view') === 'client'; } catch (error) { return false; }
  }

  function applyViewMode() {
    var client = isClientView();
    document.body.classList.toggle('client-view', client);
    if (client) state.filter = 'all';
  }

  function eventList() {
    if (Array.isArray(CFG.events) && CFG.events.length) return CFG.events;
    return CFG.event ? [CFG.event] : [];
  }

  function currentEvent() {
    var list = eventList();
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === state.eventId) return list[i];
    }
    return list[0] || CFG.event || {};
  }

  function clientViewHref() {
    return '?event=' + encodeURIComponent(currentEvent().id || '') + '&view=client';
  }

  function clientGalleryUrl() {
    var url = new URL(location.origin + location.pathname);
    url.searchParams.set('event', currentEvent().id || '');
    url.searchParams.set('view', 'client');
    return url.toString();
  }

  function initEvent() {
    var list = eventList();
    var wanted = '';
    try { wanted = new URLSearchParams(location.search).get('event') || ''; } catch (error) { wanted = ''; }
    var found = list.filter(function (e) { return e.id === wanted; })[0];
    state.eventId = (found || list[0] || {}).id || '';
    var select = document.getElementById('eventSelect');
    if (!select) return;
    select.innerHTML = '';
    list.forEach(function (e) {
      var option = document.createElement('option');
      option.value = e.id;
      option.textContent = e.name + (e.date ? ' · ' + e.date : '');
      select.appendChild(option);
    });
    select.value = state.eventId;
  }

  function cacheEls() {
    $el.gallery = $('#gallery');
    $el.emptyState = $('#emptyState');
    $el.galleryStatus = $('#galleryStatus');
    $el.eventTitle = $('#eventTitle');
    $el.coverImage = $('#coverImage');
    $el.coverPlaceholder = $('#coverPlaceholder');
    $el.loadMoreBtn = $('#loadMoreBtn');
    $el.eventMeta = $('#eventMeta');
    $el.eventCounts = $('#eventCounts');
    $el.footerEvent = $('#footerEvent');
    $el.selectionBar = $('#selectionBar');
    $el.selectedCount = $('#selectedCount');
    $el.search = $('#searchInput');
    $el.sort = $('#sortSelect');
    $el.selectModeBtn = $('#selectModeBtn');
    $el.gridBtn = $('#gridBtn');
    $el.listBtn = $('#listBtn');
    $el.uploadForm = $('#uploadForm');
    $el.fileInput = $('#fileInput');
    $el.fileNameInput = $('#fileNameInput');
    $el.uploadCaption = $('#uploadCaption');
    $el.uploadBtn = $('#uploadBtn');
    $el.uploadStatus = $('#uploadStatus');
    $el.detailEmpty = $('#detailEmpty');
    $el.detailPanel = $('#detailPanel');
    $el.detailThumb = $('#detailThumb');
    $el.detailName = $('#detailName');
    $el.detailMeta = $('#detailMeta');
    $el.clientFileName = $('#clientFileName');
    $el.clientCaption = $('#clientCaption');
    $el.clientStatus = $('#clientStatus');
    $el.editFileName = $('#editFileName');
    $el.editCaption = $('#editCaption');
    $el.editStatus = $('#editStatus');
    $el.translateLang = $('#translateLang');
    $el.translateBtn = $('#translateBtn');
    $el.translateStatus = $('#translateStatus');
    $el.insightsBtn = $('#insightsBtn');
    $el.insightsStatus = $('#insightsStatus');
    $el.insightsResult = $('#insightsResult');
    $el.inspectBtn = $('#inspectBtn');
    $el.inspectResult = $('#inspectResult');
    $el.inspectResultBody = $('#inspectResultBody');
    $el.inspectHistory = $('#inspectHistory');
    $el.inspectWhen = $('#inspectWhen');
    $el.saveAssetBtn = $('#saveAssetBtn');
    $el.deleteAssetBtn = $('#deleteAssetBtn');
    $el.detailStatus = $('#detailStatus');
    $el.historyPanel = $('#historyPanel');
    $el.historyCount = $('#historyCount');
    $el.historyStatus = $('#historyStatus');
    $el.historyList = $('#historyList');
    $el.downloadReportBtn = $('#downloadReportBtn');
    $el.reportStatus = $('#reportStatus');
    $el.askHelpBtn = $('#askHelpBtn');
    $el.contact = $('#contactPhotographer');
    $el.footerContactWrap = $('#footerContactWrap');
    $el.footerContact = $('#footerContact');
    $el.qnaForm = $('#qnaForm');
    $el.qnaQuestion = $('#qnaQuestion');
    $el.qnaBtn = $('#qnaBtn');
    $el.qnaStatus = $('#qnaStatus');
    $el.qnaAnswer = $('#qnaAnswer');
    $el.faqExamples = $('#helpCard .faq-examples');
    $el.assetFaqForm = $('#assetFaqForm');
    $el.assetFaqQuestion = $('#assetFaqQuestion');
    $el.assetFaqBtn = $('#assetFaqBtn');
    $el.assetFaqStatus = $('#assetFaqStatus');
    $el.assetFaqAnswer = $('#assetFaqAnswer');
    $el.assetFaqExamples = $('#assetFaqExamples');
    $el.assetFaqContext = $('#assetFaqContext');
    $el.toastArea = $('#toastArea');
  }

  // ---------------------------------------------------------------- helpers
  function pick(obj, names) {
    if (!obj || typeof obj !== 'object') return '';
    for (var i = 0; i < names.length; i += 1) {
      if (obj[names[i]] !== undefined && obj[names[i]] !== null) return obj[names[i]];
    }
    var lower = {};
    Object.keys(obj).forEach(function (key) { lower[String(key).toLowerCase()] = obj[key]; });
    for (var j = 0; j < names.length; j += 1) {
      var k = String(names[j]).toLowerCase();
      if (lower[k] !== undefined && lower[k] !== null) return lower[k];
    }
    return '';
  }

  function decodeMaybe(value) {
    if (value && typeof value === 'object' && value.$content !== undefined) {
      try { return atob(value.$content); } catch (e) { return value.$content; }
    }
    return value;
  }

  function unwrap(value, depth) {
    depth = depth || 0;
    if (depth > 5 || value === null || value === undefined) return value;
    if (typeof value === 'string') {
      var text = value.trim();
      if (!text) return text;
      if ((text.charAt(0) === '{' && text.charAt(text.length - 1) === '}') ||
          (text.charAt(0) === '[' && text.charAt(text.length - 1) === ']')) {
        try { return unwrap(JSON.parse(text), depth + 1); } catch (e) { return value; }
      }
      return value;
    }
    if (Array.isArray(value)) return value;
    if (typeof value === 'object') {
      if (value.$content !== undefined) return unwrap(decodeMaybe(value), depth + 1);
      if (value.body !== undefined) return unwrap(value.body, depth + 1);
      if (value.Body !== undefined) return unwrap(value.Body, depth + 1);
      if (value.data !== undefined) return unwrap(value.data, depth + 1);
      if (value.documents !== undefined) return unwrap(value.documents, depth + 1);
      if (value.items !== undefined) return unwrap(value.items, depth + 1);
      if (value.value !== undefined) return unwrap(value.value, depth + 1);
    }
    return value;
  }

  function asArray(payload) {
    var value = unwrap(payload);
    if (Array.isArray(value)) return value;
    if (value && typeof value === 'object') {
      var keys = ['documents', 'items', 'assets', 'results', 'value'];
      for (var i = 0; i < keys.length; i += 1) {
        if (Array.isArray(value[keys[i]])) return value[keys[i]];
      }
      // A single document response is still useful for detail views.
      if (value.id !== undefined || value.fileName !== undefined) return [value];
    }
    return [];
  }

  function asDocument(payload) {
    var value = unwrap(payload);
    if (Array.isArray(value)) return value.length ? value[0] : null;
    if (value && typeof value === 'object') {
      var keys = ['documents', 'items', 'assets', 'results'];
      for (var i = 0; i < keys.length; i += 1) {
        if (Array.isArray(value[keys[i]])) return value[keys[i]][0] || null;
      }
      return value;
    }
    return null;
  }

  function normalizeAsset(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    return {
      id: String(pick(src, ['id', 'assetID', 'assetId', 'ID']) || ''),
      eventID: String(pick(src, ['eventID', 'eventId', 'EventID', 'EventId']) || ''),
      eventName: String(pick(src, ['eventName', 'EventName']) || ''),
      eventDate: String(pick(src, ['eventDate', 'EventDate']) || ''),
      fileName: String(pick(src, ['fileName', 'FileName', 'filename']) || ''),
      fileLocator: String(pick(src, ['fileLocator', 'FileLocator']) || ''),
      filePath: String(pick(src, ['filePath', 'FilePath']) || ''),
      thumbPath: String(pick(src, ['thumbPath', 'ThumbPath']) || ''),
      thumbFilePath: String(pick(src, ['thumbFilePath', 'ThumbFilePath']) || ''),
      sizeBytes: Number(pick(src, ['sizeBytes', 'SizeBytes', 'size', 'Size']) || 0),
      contentType: String(pick(src, ['contentType', 'ContentType', 'type']) || ''),
      width: Number(pick(src, ['width', 'Width']) || 0),
      height: Number(pick(src, ['height', 'Height']) || 0),
      userID: String(pick(src, ['userID', 'userId', 'UserID', 'UserId']) || ''),
      userName: String(pick(src, ['userName', 'UserName', 'username']) || ''),
      uploadedAt: String(pick(src, ['uploadedAt', 'UploadedAt']) || ''),
      caption: String(pick(src, ['caption', 'Caption']) || ''),
      status: String(pick(src, ['status', 'Status']) || 'published'),
      _etag: String(pick(src, ['_etag', 'etag']) || ''),
      updatedAt: String(pick(src, ['updatedAt', 'UpdatedAt']) || '')
    };
  }

  function configValue(template) {
    return String(template || '').trim();
  }

  function endpointFor(kind, id) {
    var template = configValue((CFG.endpoints || {})[kind]);
    if (!template) throw new Error('Missing endpoint: ' + kind);
    if (template.indexOf('REPLACE') !== -1) {
      throw new Error('Replace the ' + kind + ' endpoint in js/config.js before using Azure.');
    }
    if (id !== undefined && id !== null) {
      if (template.indexOf('{id}') !== -1) {
        return template.replace('{id}', encodeURIComponent(id));
      }
      return template.replace(/\/+$/, '') + '/' + encodeURIComponent(id);
    }
    return template;
  }

  function addEventQuery(url, eventID) {
    if (!eventID) return url;
    var sep = url.indexOf('?') === -1 ? '?' : '&';
    if (/[?&]eventID=/.test(url)) return url;
    return url + sep + 'eventID=' + encodeURIComponent(eventID);
  }

  function mediaUrl(asset, preferThumb) {
    var raw = preferThumb && asset.thumbPath ? asset.thumbPath : (asset.fileLocator || asset.filePath || asset.thumbPath);
    if (!raw) return '';
    raw = String(raw).trim();
    if (!/^https?:\/\//i.test(raw)) {
      if (!CFG.mediaBase) return '';
      raw = String(CFG.mediaBase).replace(/\/+$/, '') + '/' + raw.replace(/^\/+/, '');
    }
    if (CFG.mediaSas && raw.indexOf('?') === -1) raw += '?' + String(CFG.mediaSas).replace(/^\?/, '');
    return raw;
  }

  function displayName(asset) {
    return asset.fileName || asset.id || 'untitled asset';
  }

  function formatBytes(bytes) {
    var n = Number(bytes) || 0;
    if (!n) return 'size unknown';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function formatDate(value) {
    if (!value) return '';
    var d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function mediaExpiryDate() {
    try {
      var params = new URLSearchParams(String(CFG.mediaSas || '').replace(/^\?/, ''));
      var expiry = new Date(params.get('se') || '');
      return isNaN(expiry.getTime()) ? null : expiry;
    } catch (error) {
      return null;
    }
  }

  function formatExpiry(value) {
    return value.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function showToast(message, isError) {
    // Use a custom class: Bootstrap's .toast is hidden unless it also has .show.
    if (!message) return;
    // Replace an identical toast that is still on screen, and keep at most two
    // so rapid actions do not stack over the lightbox/QnA evidence.
    $el.toastArea.children('.fh-toast').filter(function () { return $(this).text() === message; }).remove();
    while ($el.toastArea.children('.fh-toast').length >= 2) $el.toastArea.children('.fh-toast').first().remove();
    var $toast = $('<div class="fh-toast"></div>').text(message);
    if (isError) $toast.addClass('error');
    $el.toastArea.append($toast);
    setTimeout(function () { $toast.fadeOut(200, function () { $(this).remove(); }); }, 3600);
  }

  function setStatus($node, message, type) {
    $node.text(message || '');
    $node.removeClass('error success notice');
    if (type === 'error') $node.addClass('error');
    if (type === 'success') $node.addClass('success');
    if (type === 'notice') $node.addClass('notice');
  }

  // ---------------------------------------------------------------- API
  function apiRequest(kind, options) {
    options = options || {};
    var url = endpointFor(kind, options.id);
    if (kind === 'list') url = addEventQuery(url, currentEvent().id);
    var headers = { Accept: 'application/json' };
    // RIPS/UIPS/DIPS need the Cosmos partition key; the Logic Apps read it
    // from this header because {id} alone cannot identify the partition.
    if (options.id !== undefined) headers['X-Event-ID'] = currentEvent().id;
    if (options.headers) $.extend(headers, options.headers);

    var settings = {
      url: url,
      method: options.method || 'GET',
      headers: headers,
      timeout: Number(CFG.requestTimeoutMs) || 30000
    };
    if (options.formData) {
      settings.data = options.formData;
      settings.processData = false;
      settings.contentType = false;
    } else if (options.body !== undefined) {
      settings.data = JSON.stringify(options.body);
      settings.processData = false;
      settings.contentType = 'application/json; charset=utf-8';
    }

    return new Promise(function (resolve, reject) {
      $.ajax(settings)
        .done(function (data, textStatus, xhr) {
          resolve({ data: data, status: xhr.status });
        })
        .fail(function (xhr, textStatus, errorThrown) {
          var payload = unwrap(xhr.responseText || '');
          var message = 'Request failed';
          if (payload && typeof payload === 'object') {
            message = payload.error || payload.message || JSON.stringify(payload);
          } else if (typeof payload === 'string' && payload.trim()) {
            message = payload.trim();
          } else if (errorThrown) {
            message = errorThrown;
          }
          reject(new Error('HTTP ' + (xhr.status || 0) + ': ' + message));
        });
    });
  }

  function listAssets() {
    return apiRequest('list').then(function (res) {
      return asArray(res.data).map(normalizeAsset).filter(function (a) { return a.id; });
    });
  }

  function getAsset(id) {
    return apiRequest('get', { id: id }).then(function (res) {
      var doc = asDocument(res.data);
      if (!doc) throw new Error('RIPS returned no document for ' + id);
      return normalizeAsset(doc);
    });
  }

  function createAsset(formData) {
    return apiRequest('create', { method: 'POST', formData: formData }).then(function (res) {
      return asDocument(res.data);
    });
  }

  function updateAsset(id, values, expectedEtag) {
    var headers = {};
    if (expectedEtag) headers['If-Match'] = expectedEtag;
    return apiRequest('update', { id: id, method: 'PUT', body: values, headers: headers }).then(function (res) {
      return asDocument(res.data);
    });
  }

  function deleteAsset(id) {
    return apiRequest('delete', { id: id, method: 'DELETE' });
  }

  // ------------------------------------------------------- activity trail (Option A)
  // Read-only history for the selected asset. The Function stores server-owned
  // id/version/time; actor and before/after snapshots are client-claimed (no auth).
  function activityBase() {
    var raw = String(CFG.activityUrl || '').trim();
    if (!raw && CFG.inspectUrl) raw = String(CFG.inspectUrl).replace(/\/inspect\/?(\?.*)?$/i, '/activity');
    raw = raw.replace(/\/+$/, '');
    if (!raw) return '';
    // The local mock has no activity route; do not generate noisy local errors
    // unless activityUrl is explicitly configured for local development.
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(raw) && !String(CFG.activityUrl || '').trim()) return '';
    return raw;
  }

  function activityActor() {
    return {
      id: String((CFG.user && CFG.user.id) || 'unknown'),
      name: String((CFG.user && CFG.user.name) || 'Unknown')
    };
  }

  function reportBase() {
    var raw = String(CFG.reportUrl || '').trim();
    if (!raw && CFG.inspectUrl) raw = String(CFG.inspectUrl).replace(/\/inspect\/?(\?.*)?$/i, '/report');
    raw = raw.replace(/\/+$/, '');
    if (!raw) return '';
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(raw) && !String(CFG.reportUrl || '').trim()) return '';
    return raw;
  }

  function activitySnapshot(asset) {
    if (!asset) return null;
    return {
      fileName: String(asset.fileName || ''),
      caption: String(asset.caption || ''),
      status: String(asset.status || 'published'),
      width: Number(asset.width) || 0,
      height: Number(asset.height) || 0,
      sizeBytes: Number(asset.sizeBytes) || 0,
      contentType: String(asset.contentType || '')
    };
  }

  function recordActivity(action, beforeAsset, afterAsset) {
    var asset = afterAsset || beforeAsset;
    if (!asset || !asset.id) return Promise.resolve(null);
    var base = activityBase();
    if (!base) return Promise.resolve(null);
    var payload = {
      assetID: String(asset.id),
      eventID: String(asset.eventID || currentEvent().id || ''),
      action: action,
      before: beforeAsset ? activitySnapshot(beforeAsset) : null,
      after: afterAsset ? activitySnapshot(afterAsset) : null,
      actor: activityActor()
    };
    return new Promise(function (resolve) {
      $.ajax({
        url: base,
        method: 'POST',
        contentType: 'application/json; charset=utf-8',
        dataType: 'json',
        data: JSON.stringify(payload),
        timeout: 45000
      }).done(function (data) {
        resolve(data || null);
      }).fail(function (xhr) {
        // The core save/upload/delete already succeeded; history is a best-effort
        // trail and must never silently pretend to be complete.
        console.warn('Activity history was not recorded:', xhr && xhr.status);
        if (state.activeId === payload.assetID) {
          setStatus($el.historyStatus, 'History was not recorded for this change (core action succeeded).', 'error');
        }
        if (!historyWarned) {
          historyWarned = true;
          showToast('Activity history was not recorded', true);
        }
        resolve(null);
      });
    });
  }

  function historyActionLabel(action) {
    return ({
      upload: 'Uploaded',
      inspect: 'Inspector metadata',
      edit: 'Edited',
      status: 'Status changed',
      delete: 'Deleted'
    })[action] || String(action || 'Event');
  }

  function historyFieldLabel(field) {
    return ({
      fileName: 'File name',
      caption: 'Caption',
      status: 'Status',
      width: 'Width',
      height: 'Height',
      sizeBytes: 'Size',
      contentType: 'Type'
    })[field] || field;
  }

  function historyValue(field, value) {
    if (value === null || value === undefined || value === '') return '-';
    if (field === 'sizeBytes') return formatBytes(value);
    return String(value);
  }

  function historyTime(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return String(value || '');
    return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function resetHistory() {
    historySeq += 1;
    state.historyEvents = [];
    state.historyLoadedId = null;
    state.historyLoadingId = null;
    state.historyError = '';
    if (!$el.historyPanel || !$el.historyPanel.length) return;
    $el.historyCount.text('');
    $el.historyList.empty();
    setStatus($el.historyStatus, '');
    $el.historyPanel.prop('open', false);
  }

  function renderHistory() {
    if (!$el.historyList || !$el.historyList.length) return;
    var events = state.historyEvents || [];
    $el.historyCount.text(events.length ? '(' + events.length + ')' : '');
    $el.historyList.empty();
    if (state.historyError) {
      setStatus($el.historyStatus, state.historyError, 'error');
      return;
    }
    if (state.historyLoadingId && !events.length) {
      setStatus($el.historyStatus, 'Loading history…', 'notice');
      return;
    }
    setStatus($el.historyStatus, '');
    if (!events.length) {
      $el.historyList.append($('<li class="history-empty"></li>').text('No history recorded yet for this photo.'));
      return;
    }
    events.slice().sort(function (a, b) { return (Number(b.version) || 0) - (Number(a.version) || 0); }).forEach(function (event) {
      var $item = $('<li class="history-item"></li>');
      var $head = $('<div class="history-item-head"></div>');
      $head.append($('<span class="history-action"></span>').text(historyActionLabel(event.action)));
      $head.append($('<span class="history-version"></span>').text('v' + Number(event.version || 0)));
      $head.append($('<span class="history-time"></span>').text(historyTime(event.at)));
      $item.append($head);
      var actor = event.actor || {};
      $item.append($('<div class="history-actor"></div>').text('Actor (claimed): ' + String(actor.name || 'Unknown') + ' · ' + String(actor.id || 'unknown')));
      var changes = Array.isArray(event.changes) ? event.changes : [];
      if (changes.length) {
        var $changes = $('<ul class="history-changes"></ul>');
        changes.slice(0, 6).forEach(function (change) {
          var $row = $('<li></li>');
          $row.append($('<span class="history-change-field"></span>').text(historyFieldLabel(change.field) + ': '));
          $row.append($('<span class="history-before"></span>').text(historyValue(change.field, change.before)));
          $row.append('<span class="history-arrow">→</span>');
          $row.append($('<span class="history-after"></span>').text(historyValue(change.field, change.after)));
          $changes.append($row);
        });
        $item.append($changes);
        if (changes.length > 6) $item.append($('<div class="history-more"></div>').text('+ ' + (changes.length - 6) + ' more field(s)'));
      }
      $el.historyList.append($item);
    });
  }

  function loadHistory(assetID) {
    if (!assetID || isClientView()) {
      resetHistory();
      return;
    }
    var base = activityBase();
    if (!base) {
      state.historyEvents = [];
      state.historyLoadedId = null;
      state.historyLoadingId = null;
      state.historyError = '';
      renderHistory();
      if (!$el.historyStatus || !$el.historyStatus.length) return;
      setStatus($el.historyStatus, 'History is not configured for this environment.');
      return;
    }
    var seq = ++historySeq;
    state.historyLoadingId = assetID;
    state.historyError = '';
    renderHistory();
    var url = base + '?assetID=' + encodeURIComponent(assetID) + '&eventID=' + encodeURIComponent(currentEvent().id || '');
    $.ajax({ url: url, method: 'GET', dataType: 'json', timeout: 45000 })
      .done(function (data) {
        if (seq !== historySeq || state.activeId !== assetID) return;
        state.historyEvents = data && Array.isArray(data.events) ? data.events : [];
        state.historyLoadedId = assetID;
        state.historyLoadingId = null;
        state.historyError = '';
        renderHistory();
      })
      .fail(function (xhr) {
        if (seq !== historySeq || state.activeId !== assetID) return;
        state.historyLoadingId = null;
        state.historyError = 'History unavailable (' + (xhr && xhr.status ? 'HTTP ' + xhr.status : 'network') + ').';
        renderHistory();
      });
  }

  function reportDownloadName(asset, headerValue) {
    var fromHeader = '';
    if (headerValue) {
      var m = /filename="?([^";]+)"?/i.exec(headerValue);
      if (m) fromHeader = m[1];
    }
    if (fromHeader) return fromHeader;
    return 'FrameHarbour-' + String((asset && asset.fileName) || 'photo').replace(/\.jpe?g$/i, '').replace(/[^A-Za-z0-9._-]+/g, '-') + '-report.pdf';
  }

  function downloadReport() {
    if (!state.activeId) return;
    var base = reportBase();
    if (!base) {
      setStatus($el.reportStatus, 'PDF report is not configured for this environment.', 'error');
      return;
    }
    var asset = activeAsset() || state.currentDetail || {};
    if (String(asset.status || 'published') !== 'published') {
      setStatus($el.reportStatus, 'PDF report is available for published photos only.', 'notice');
      return;
    }
    var url = base + '?assetID=' + encodeURIComponent(state.activeId) + '&eventID=' + encodeURIComponent(currentEvent().id || '') + '&lang=ga';
    var btn = $el.downloadReportBtn;
    btn.prop('disabled', true);
    setStatus($el.reportStatus, 'Building PDF report from canonical data + original JPEG…', 'notice');
    fetch(url, { method: 'GET', headers: { Accept: 'application/pdf' }, signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(90000) : undefined })
      .then(function (response) {
        if (!response.ok) {
          return response.text().then(function (text) {
            var msg = 'HTTP ' + response.status;
            try { var j = JSON.parse(text); if (j && j.error) msg = j.error; } catch (error) { /* noop */ }
            throw new Error(msg);
          });
        }
        var disposition = response.headers.get('Content-Disposition') || '';
        return response.blob().then(function (blob) {
          var objectUrl = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = objectUrl;
          a.download = reportDownloadName(asset, disposition);
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 30000);
          setStatus($el.reportStatus, 'PDF report generated and download triggered.', 'success');
          showToast('PDF report download triggered');
        });
      })
      .catch(function (error) {
        setStatus($el.reportStatus, 'PDF report failed: ' + (error && error.message ? error.message : 'request failed'), 'error');
        showToast('PDF report failed', true);
      })
      .finally(function () { var current = activeAsset() || state.currentDetail || {}; btn.prop('disabled', String(current.status || 'published') !== 'published'); });
  }

  // ---------------------------------------------------------------- rendering
  function filteredAssets() {
    var term = String($el.search.val() || '').trim().toLowerCase();
    var filter = state.filter;
    var result = state.assets.filter(function (asset) {
      if (filter !== 'all') {
        var status = String(asset.status || 'published').toLowerCase();
        if (['published', 'draft', 'archived'].indexOf(filter) !== -1) {
          if (status !== filter) return false;
        } else {
          var hay = (asset.caption + ' ' + asset.fileName).toLowerCase();
          if (hay.indexOf(filter) === -1) return false;
        }
      }
      if (!term) return true;
      return (asset.fileName + ' ' + asset.caption + ' ' + asset.userName).toLowerCase().indexOf(term) !== -1;
    });

    result.sort(function (a, b) {
      if (state.sort === 'name') return displayName(a).localeCompare(displayName(b));
      var at = Date.parse(a.uploadedAt) || 0;
      var bt = Date.parse(b.uploadedAt) || 0;
      if (state.sort === 'oldest') return at - bt;
      return bt - at;
    });
    return result;
  }

  function renderEventHeader() {
    var first = state.assets[0] || {};
    var event = currentEvent();
    var title = first.eventName || event.name || 'Event gallery';
    var date = first.eventDate || event.date || '';
    var venue = event.venue || '';
    var meta = [formatDate(date), venue].filter(Boolean).join(' · ') || 'Event metadata comes from the RAI documents';
    $el.eventTitle.text(title);
    $el.eventMeta.text(meta);
    var totalBytes = state.assets.reduce(function (sum, asset) { return sum + (Number(asset.sizeBytes) || 0); }, 0);
    $el.eventCounts.text(
      state.assets.length + (state.assets.length === 1 ? ' photo' : ' photos') +
      (totalBytes ? ' · ' + formatBytes(totalBytes) + ' originals' : '') +
      (state.assets.length ? ' · ' + state.assets.filter(function (a) { return Number(a.width) > 0 && Number(a.height) > 0; }).length + '/' + state.assets.length + ' inspected' : '')
    );
    var expiry = mediaExpiryDate();
    if (expiry) {
      var expiryLabel = formatExpiry(expiry);
      $('#linkStateText').text('Read-only link · expires ' + expiryLabel);
      $('#accessExpiry').text('Expires ' + expiryLabel);
      var daysLeft = Math.max(0, Math.ceil((expiry.getTime() - Date.now()) / 86400000));
      $('#expiryBadge').text(daysLeft + 'd').attr('title', 'Read-only gallery link · valid until ' + expiryLabel);
    }
    $el.footerEvent.text(title + (date ? ' · ' + formatDate(date) : ''));
    document.title = 'FrameHarbour - ' + title;
    $('#previewClientLink').attr('href', clientViewHref());
    $('#uploadEventLabel').text(event.name || title);

    var cover = state.assets.length ? mediaUrl(state.assets[0], true) : '';
    if (cover) {
      $el.coverImage.attr('src', cover).prop('hidden', false);
      $el.coverPlaceholder.prop('hidden', true);
    } else {
      $el.coverImage.removeAttr('src').prop('hidden', true);
      $el.coverPlaceholder.prop('hidden', false);
    }
  }

  function updateTabCounts() {
    var counts = { all: state.assets.length, published: 0, draft: 0, archived: 0 };
    state.assets.forEach(function (asset) {
      var status = String(asset.status || 'published').toLowerCase();
      if (status !== 'published' && status !== 'draft' && status !== 'archived') status = 'published';
      counts[status] += 1;
    });
    $('.tab-count').each(function () {
      var key = String($(this).attr('data-count') || '');
      if (Object.prototype.hasOwnProperty.call(counts, key)) $(this).text(counts[key]);
    });
  }

  function renderGallery() {
    var all = filteredAssets();
    var assets = all.slice(0, state.visibleCount);
    $el.gallery.empty();
    updateTabCounts();

    if (!all.length) {
      $el.emptyState.show();
      $el.emptyState.find('h2').text(state.assets.length ? 'No matching photos' : 'No assets yet');
      $el.emptyState.find('p').text(state.assets.length
        ? 'Adjust the filter, search term or sort order.'
        : 'Upload a JPEG to start the gallery, or check the API configuration.');
      $el.gallery.append($el.emptyState);
    } else {
      $el.emptyState.hide();
      assets.forEach(function (asset) {
        $el.gallery.append(renderCard(asset));
      });
    }

    $el.loadMoreBtn.prop('hidden', all.length <= state.visibleCount);
    setStatus($el.galleryStatus, state.assets.length
      ? 'Showing ' + assets.length + ' of ' + all.length + ' matching assets'
      : 'No assets returned by RAI', '');
  }

  function renderCard(asset) {
    var $card = $('<article class="asset-card"></article>').attr('data-id', asset.id);
    var $thumb = $('<div class="asset-thumb"></div>');
    var thumb = mediaUrl(asset, true);
    if (thumb) {
      $('<img alt="">')
        .attr('src', thumb)
        .attr('alt', asset.caption || displayName(asset))
        .attr('data-open', asset.id)
        .attr('loading', 'lazy')
        .attr('decoding', 'async')
        .on('error', function () {
          var full = mediaUrl(asset, false);
          if (full && full !== thumb) {
            $(this).attr('src', full);
          } else {
            $(this).remove();
            $thumb.text('preview unavailable');
          }
        })
        .appendTo($thumb);
    } else {
      $thumb.text('no preview');
    }

    $('<input type="checkbox" class="asset-check">')
      .prop('checked', state.selectedIds.has(asset.id))
      .attr('data-id', asset.id)
      .attr('aria-label', 'Select ' + displayName(asset))
      .appendTo($thumb);

    var full = mediaUrl(asset, false);
    if (full) {
      $('<button type="button" class="asset-download" title="Download original">Save</button>')
        .attr('data-download', asset.id)
        .appendTo($thumb);
    } else {
      $('<span class="asset-download">No URL</span>').appendTo($thumb);
    }
    $card.append($thumb);

    var $body = $('<div class="asset-body"></div>');
    $('<button class="asset-title" type="button"></button>')
      .text(displayName(asset))
      .attr('data-open', asset.id)
      .appendTo($body);
    $('<div class="asset-caption"></div>').text(asset.caption || 'No caption').appendTo($body);
    $('<div class="asset-meta"></div>')
      .text([formatBytes(asset.sizeBytes), asset.status, formatDate(asset.uploadedAt)].filter(Boolean).join(' · '))
      .appendTo($body);
    $card.append($body);
    return $card;
  }

  function renderSelection() {
    var count = state.selectedIds.size;
    $el.gallery.toggleClass('select-mode', state.selectMode);
    $el.selectedCount.text(count + ' selected');
    $el.selectionBar.prop('hidden', count === 0);
    $el.selectModeBtn.attr('aria-pressed', state.selectMode ? 'true' : 'false')
      .toggleClass('active', state.selectMode)
      .text(state.selectMode ? 'Done' : 'Select');
  }

  function renderDetail(asset) {
    state.currentDetail = asset || null;
    if (!asset) {
      $el.detailEmpty.show();
      $el.detailPanel.prop('hidden', true);
      if ($el.assetFaqContext) $el.assetFaqContext.text('');
      return;
    }
    $el.detailEmpty.hide();
    $el.detailPanel.prop('hidden', false);
    if ($el.downloadReportBtn && $el.downloadReportBtn.length) {
      var reportable = String(asset.status || 'published') === 'published';
      $el.downloadReportBtn.prop('disabled', !reportable).attr('title', reportable ? '' : 'PDF report is available for published photos only');
    }
    $el.detailName.text(displayName(asset));
    $el.detailMeta.text([
      formatBytes(asset.sizeBytes),
      asset.contentType || 'image/jpeg',
      asset.width && asset.height ? asset.width + '×' + asset.height : '',
      asset.status
    ].filter(Boolean).join(' · '));
    if ($el.assetFaqContext) {
      $el.assetFaqContext.text([
        displayName(asset),
        asset.width && asset.height ? asset.width + '×' + asset.height + ' px' : 'not inspected',
        formatBytes(asset.sizeBytes),
        asset.status || 'published'
      ].filter(Boolean).join(' · '));
    }
    if ($el.clientFileName) $el.clientFileName.text(asset.fileName || '-');
    if ($el.clientCaption) $el.clientCaption.text(asset.caption || '(empty caption)');
    if ($el.clientStatus) $el.clientStatus.text(asset.status || 'published');
    $el.editFileName.val(asset.fileName || '');
    $el.editCaption.val(asset.caption || '');
    $el.editStatus.val(asset.status || 'published');
    $el.detailThumb.empty();
    var thumb = mediaUrl(asset, true);
    if (thumb) {
      $('<img alt="">')
        .attr('src', thumb)
        .attr('alt', asset.caption || displayName(asset))
        .on('error', function () {
          var full = mediaUrl(asset, false);
          if (full && full !== thumb) $(this).attr('src', full);
          else { $(this).remove(); $el.detailThumb.text('thumb'); }
        })
        .appendTo($el.detailThumb);
    } else {
      $el.detailThumb.text('thumb');
    }
  }

  var lastFocused = null;

  function syncModalLayers() {
    var open = $('.modal:not([hidden])').get();
    var top = open.length ? open[open.length - 1] : null;
    $('main, .site-header, .site-footer').each(function () {
      if (open.length) this.setAttribute('inert', ''); else this.removeAttribute('inert');
    });
    $('.modal').each(function () {
      if (this.hidden) { this.removeAttribute('inert'); return; }
      if (this !== top) this.setAttribute('inert', ''); else this.removeAttribute('inert');
    });
  }

  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal || !modal.hidden) return;
    lastFocused = document.activeElement;
    if ($el.toastArea) $el.toastArea.empty();
    modal.hidden = false;
    document.body.classList.add('modal-open');
    syncModalLayers();
    var close = modal.querySelector('.modal-close');
    if (close) {
      try { close.focus(); } catch (error) { /* noop */ }
    }
  }

  function closeModal(id) {
    var modal = document.getElementById(id);
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (!document.querySelector('.modal:not([hidden])')) document.body.classList.remove('modal-open');
    syncModalLayers();
    if (id === 'detailModal') {
      state.activeId = null;
      resetHistory();
      setStatus($el.reportStatus, '');
      if ($el.downloadReportBtn) $el.downloadReportBtn.prop('disabled', false);
      if ($el.inspectResult) $el.inspectResult.prop('hidden', true);
      if ($el.inspectHistory) $el.inspectHistory.text('');
      renderDetail(null);
      if (location.hash.indexOf('#asset=') === 0) history.replaceState(null, '', location.pathname + location.search);
    }
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (error) { /* noop */ }
    }
  }

  function openDetailFor(id) {
    openModal('detailModal');
    var target = '#asset=' + encodeURIComponent(id);
    if (location.hash !== target) history.replaceState(null, '', target);
  }

  function detailFormEdited() {
    var current = state.currentDetail;
    if (!current) return false;
    return String($el.editFileName.val() || '') !== String(current.fileName || '') ||
      String($el.editCaption.val() || '') !== String(current.caption || '') ||
      String($el.editStatus.val() || 'published') !== String(current.status || 'published');
  }

  function selectAsset(id) {
    state.activeId = id;
    resetHistory();
    setStatus($el.reportStatus, '');
    if ($el.downloadReportBtn) $el.downloadReportBtn.prop('disabled', false);
    setStatus($el.translateStatus, '');
    setStatus($el.insightsStatus, '');
    $el.insightsResult.empty().prop('hidden', true);
    setStatus($el.detailStatus, '');
    if ($el.inspectResult) $el.inspectResult.prop('hidden', true);
    if ($el.inspectResultBody) $el.inspectResultBody.text('');
    if ($el.inspectHistory) $el.inspectHistory.text('');
    if ($el.inspectWhen) $el.inspectWhen.text('');
    setStatus($el.assetFaqStatus, '');
    $el.assetFaqQuestion.val('');
    $el.assetFaqAnswer.empty().prop('hidden', true);
    var local = state.assets.filter(function (a) { return a.id === id; })[0];
    if (local) {
      renderDetail(local);
      openDetailFor(id);
    }
    if (!isClientView()) loadHistory(id);
    getAsset(id).then(function (asset) {
      // Merge RIPS fields without discarding useful RAI fields.
      var merged = $.extend({}, local || {}, asset);
      var index = state.assets.findIndex(function (a) { return a.id === id; });
      if (index >= 0) state.assets[index] = merged;
      // A slow RIPS response must never overwrite a caption/status/name the user
      // (or an AI action) has already changed while RIPS was in flight. Keep the
      // live form values; still adopt the fresh RIPS metadata/ETag for saving.
      if (detailFormEdited()) {
        state.currentDetail = merged;
      } else {
        renderDetail(merged);
        openDetailFor(id);
      }
      renderEventHeader();
    }).catch(function (error) {
      if (local) setStatus($el.detailStatus, error.message, 'error');
      else setStatus($el.galleryStatus, 'RIPS failed for ' + id + ': ' + error.message, 'error');
      showToast(error.message, true);
    });
  }

  // ---------------------------------------------------------------- actions
  function loadAssets() {
    var seq = ++loadSeq;
    state.loading = true;
    $el.galleryStatus.text('Loading assets from RAI…');
    listAssets().then(function (assets) {
      if (seq !== loadSeq) return;
      if (isClientView()) {
        assets = assets.filter(function (a) { return String(a.status || 'published').toLowerCase() === 'published'; });
      }
      state.assets = assets;
      state.visibleCount = PAGE_SIZE;
      state.selectedIds.clear();
      if (state.activeId && !assets.some(function (a) { return a.id === state.activeId; })) {
        state.activeId = null;
        renderDetail(null);
      }
      renderEventHeader();
      renderGallery();
      renderSelection();
    }).catch(function (error) {
      if (seq !== loadSeq) return;
      state.assets = [];
      renderEventHeader();
      renderGallery();
      renderSelection();
      $el.emptyState.find('h2').text('API not reachable');
      $el.emptyState.find('p').text(error.message);
      setStatus($el.galleryStatus, 'RAI failed: ' + error.message, 'error');
      showToast(error.message, true);
    }).finally(function () {
      if (seq === loadSeq) state.loading = false;
    });
  }

  function makeThumbnail(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var width = img.naturalWidth || img.width;
          var height = img.naturalHeight || img.height;
          if (!width || !height) throw new Error('Image has no usable dimensions');
          var scale = Math.min(1, THUMBNAIL_MAX_EDGE / Math.max(width, height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(width * scale));
          canvas.height = Math.max(1, Math.round(height * scale));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            if (blob) resolve(blob);
            else reject(new Error('Could not create a preview image'));
          }, 'image/jpeg', THUMBNAIL_QUALITY);
        } catch (error) {
          URL.revokeObjectURL(url);
          reject(error);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Could not decode this JPEG file'));
      };
      img.src = url;
    });
  }

  function inspectAndPersist(asset) {
    if (!String(CFG.inspectUrl || '').trim()) return Promise.resolve(asset);
    var media = mediaUrl(asset, false);
    if (!media) return Promise.resolve(asset);
    var url = String(CFG.inspectUrl).replace(/\/+$/, '') + '?url=' + encodeURIComponent(media);
    return new Promise(function (resolve, reject) {
      $.ajax({ url: url, method: 'GET', headers: { Accept: 'application/json' }, timeout: 30000 })
        .done(function (data) {
          var payload = unwrap(data);
          if (!payload || !payload.width || !payload.height) {
            reject(new Error('Inspector returned no dimensions'));
            return;
          }
          updateAsset(asset.id, {
            width: payload.width,
            height: payload.height,
            sizeBytes: payload.sizeBytes || asset.sizeBytes,
            contentType: payload.contentType || asset.contentType
          }, asset._etag).then(function (updated) {
            resolve($.extend({}, asset, updated || {}));
          }).catch(reject);
        })
        .fail(function (xhr, status, error) {
          reject(new Error('Automatic inspect failed: ' + (error || status)));
        });
    });
  }

  function uploadFiles(files) {
    var valid = [];
    var rejected = [];
    files.forEach(function (file) {
      if (!/^image\/jpeg$/i.test(file.type) && !/\.jpe?g$/i.test(file.name)) rejected.push(file.name + ': not JPEG');
      else if (file.size > MAX_IMAGE_BYTES) rejected.push(file.name + ': over 20 MB');
      else valid.push(file);
    });
    if (!valid.length) {
      setStatus($el.uploadStatus, rejected.join('; ') || 'Choose JPEG files first.', 'error');
      return;
    }
    if (valid.length > 50) {
      setStatus($el.uploadStatus, 'Please upload at most 50 files per batch.', 'error');
      return;
    }

    var single = valid.length === 1;
    var customName = String($el.fileNameInput.val() || '').trim();
    var customCaption = String($el.uploadCaption.val() || '').trim();
    var uploaded = [];
    var failed = rejected.slice();
    var inspectFailed = 0;
    var inspected = 0;
    var chain = Promise.resolve();
    $el.uploadBtn.prop('disabled', true);

    valid.forEach(function (file, i) {
      chain = chain.then(function () {
        var fileName = single ? (customName || file.name) : file.name;
        var caption = single ? customCaption : '';
        setStatus($el.uploadStatus, 'Preparing preview ' + (i + 1) + '/' + valid.length + ': ' + fileName + '…');
        return makeThumbnail(file).then(function (thumbBlob) {
          var event = currentEvent();
          var formData = new FormData();
          formData.append('File', file);
          formData.append('Thumb', thumbBlob, 'preview.jpg');
          formData.append('fileName', fileName);
          formData.append('eventID', event.id);
          formData.append('eventName', event.name || '');
          formData.append('eventDate', event.date || '');
          formData.append('userID', (CFG.user && CFG.user.id) || '');
          formData.append('userName', (CFG.user && CFG.user.name) || '');
          formData.append('contentType', 'image/jpeg');
          formData.append('sizeBytes', String(file.size || 0));
          formData.append('caption', caption);
          setStatus($el.uploadStatus, 'Uploading ' + (i + 1) + '/' + valid.length + ': ' + fileName + '…');
          return createAsset(formData);
        }).then(function (created) {
          var createdAsset = normalizeAsset(created);
          var createdId = createdAsset && createdAsset.id;
          if (!createdId) throw new Error('IUPS returned no id');
          uploaded.push({ id: String(createdId), fileName: fileName });
          // Record the upload first (as the browser-claimed initial snapshot),
          // then let the advanced inspector update it. History failures never
          // fail the actual upload.
          return recordActivity('upload', null, createdAsset).then(function () {
            // Advanced feature integrated into upload: inspect and persist real
            // dimensions immediately; failure here does not fail the upload.
            return inspectAndPersist(createdAsset).then(function (updated) {
              inspected += 1;
              return recordActivity('inspect', createdAsset, updated);
            }).catch(function () {
              inspectFailed += 1;
            });
          });
        }).catch(function (error) {
          failed.push(file.name + ': ' + error.message);
        });
      });
    });

    chain.then(function () {
      $el.uploadForm[0].reset();
      var message = uploaded.length
        ? 'Uploaded ' + uploaded.length + ' asset' + (uploaded.length === 1 ? '' : 's') + ' · auto-inspected ' + inspected
        : 'Upload failed';
      if (inspectFailed) message += ' · ' + inspectFailed + ' inspect fallback (use Inspect image)';
      if (failed.length) message += ' · ' + failed.length + ' failed: ' + failed.join('; ');
      setStatus($el.uploadStatus, message, uploaded.length ? 'success' : 'error');
      showToast(uploaded.length ? 'Uploaded ' + uploaded.length + ' asset' + (uploaded.length === 1 ? '' : 's') : 'Upload failed', !uploaded.length);
      loadAssets();
      if (uploaded.length && !failed.length) closeModal('uploadModal');
      if (uploaded.length === 1) selectAsset(uploaded[0].id);
    }).finally(function () {
      $el.uploadBtn.prop('disabled', false);
    });
  }

  function uploadAsset(event) {
    event.preventDefault();
    var input = $el.fileInput[0];
    var files = input && input.files ? Array.prototype.slice.call(input.files) : [];
    if (!files.length) {
      setStatus($el.uploadStatus, 'Choose a JPEG file first.', 'error');
      return;
    }
    uploadFiles(files);
  }

  function saveAsset() {
    if (!state.activeId) return;
    var current = state.assets.filter(function (a) { return a.id === state.activeId; })[0] || {};
    var beforeSave = $.extend({}, current);
    var values = {
      fileName: String($el.editFileName.val() || '').trim(),
      caption: String($el.editCaption.val() || '').trim(),
      status: String($el.editStatus.val() || 'published')
    };
    if (!values.fileName) {
      setStatus($el.detailStatus, 'File name cannot be empty.', 'error');
      return;
    }
    $el.saveAssetBtn.prop('disabled', true);
    setStatus($el.detailStatus, 'Saving…');
    updateAsset(state.activeId, values, current._etag).then(function (updated) {
      var index = state.assets.findIndex(function (a) { return a.id === state.activeId; });
      if (index >= 0) state.assets[index] = $.extend({}, state.assets[index], updated || {}, values);
      var afterSave = $.extend({}, current, updated || {}, values);
      setStatus($el.detailStatus, 'Saved.', 'success');
      setStatus($el.translateStatus, '');
      showToast('Metadata updated');
      recordActivity('edit', beforeSave, afterSave).then(function () {
        if (state.activeId) loadHistory(state.activeId);
      });
      loadAssets();
    }).catch(function (error) {
      if (/HTTP (409|412)/.test(error.message)) {
        setStatus($el.detailStatus, 'This asset changed elsewhere. Reloading the latest version…', 'error');
        showToast('Asset changed elsewhere - reloaded latest version', true);
        selectAsset(state.activeId);
        return;
      }
      setStatus($el.detailStatus, error.message, 'error');
      showToast(error.message, true);
    }).finally(function () {
      $el.saveAssetBtn.prop('disabled', false);
    });
  }

  function openDeleteReview() {
    if (!state.activeId) return;
    var asset = activeAsset();
    if (!asset) return;
    $('#deleteReviewName').text(asset.fileName || asset.id || 'this photo');
    var meta = [];
    if (Number(asset.width) > 0 && Number(asset.height) > 0) meta.push(asset.width + '×' + asset.height + ' px');
    if (Number(asset.sizeBytes) > 0) meta.push(formatBytes(asset.sizeBytes));
    if (asset.status) meta.push(String(asset.status));
    $('#deleteReviewMeta').text(meta.join(' · '));
    $('#confirmDeleteBtn').prop('disabled', false).text('Delete permanently');
    setStatus($('#deleteReviewStatus'), '');
    openModal('deleteModal');
  }

  function cancelDeleteReview() {
    closeModal('deleteModal');
    showToast('Review closed - nothing was deleted');
  }

  function confirmDeleteAsset() {
    var id = state.activeId;
    if (!id) { closeModal('deleteModal'); return; }
    var beforeDelete = $.extend({}, activeAsset() || {});
    $('#confirmDeleteBtn').prop('disabled', true).text('Deleting…');
    setStatus($('#deleteReviewStatus'), 'Deleting original, preview and metadata…');
    deleteAsset(id).then(function () {
      recordActivity('delete', beforeDelete, null);
      state.selectedIds.delete(id);
      closeModal('deleteModal');
      closeModal('detailModal');
      showToast('Asset deleted');
      loadAssets();
    }).catch(function (error) {
      setStatus($('#deleteReviewStatus'), 'Delete failed: ' + error.message, 'error');
      showToast(error.message, true);
    }).finally(function () {
      $('#confirmDeleteBtn').prop('disabled', false).text('Delete permanently');
    });
  }

  function downloadName(asset) {
    return String(asset.fileName || ('frameharbour-' + asset.id + '.jpg')).replace(/[\\/:*?"<>|]+/g, '_');
  }

  function createDownloadCard(asset) {
    var $center = $('#downloadCenter');
    if (!$center.length) return null;
    while ($center.children('.download-card').length >= 3) $center.children('.download-card').first().remove();
    var fileName = downloadName(asset);
    var $card = $('<section class="download-card" role="status" aria-live="polite"></section>');
    var $title = $('<strong class="download-title"></strong>').text(fileName);
    var $state = $('<p class="download-state"></p>').text('Preparing download…');
    var $progress = $('<progress class="download-progress" max="100" value="0" hidden></progress>');
    var $actions = $('<div class="download-actions"></div>');
    var $dismiss = $('<button type="button" class="btn btn-outline-dark btn-sm" data-dismiss>Dismiss</button>');
    $dismiss.on('click', function () {
      $card.remove();
      if (!$center.children('.download-card').length) $center.prop('hidden', true);
    });
    $actions.append($dismiss);
    $card.append($title, $state, $progress, $actions);
    $center.append($card).prop('hidden', false);
    return {
      update: function (received, total) {
        $progress.prop('hidden', false);
        if (total > 0) {
          $progress.val(Math.min(100, Math.round((received / total) * 100)));
          $state.text('Downloading ' + fileName + '… ' + formatBytes(received) + ' / ' + formatBytes(total));
        } else {
          $state.text('Downloading ' + fileName + '… ' + formatBytes(received));
        }
      },
      complete: function (result) {
        $card.addClass('done');
        $progress.prop('hidden', false).val(100);
        $state.text('Download triggered - ' + formatBytes(result.size) + ' ready. Check your browser Downloads; if no file appears, use Download file.');
        $actions.prepend(
          $('<a class="btn btn-primary btn-sm"></a>')
            .attr({ href: result.objectUrl, download: result.fileName })
            .text('Download file')
        );
      },
      fail: function (error, url) {
        $card.addClass('failed');
        $progress.prop('hidden', true);
        $state.text('Automatic download failed: ' + (error && error.message ? error.message : 'request failed') + '. Use the fallback link.');
        if (url) {
          $actions.prepend(
            $('<a class="btn btn-outline-dark btn-sm"></a>')
              .attr({ href: url, target: '_blank', rel: 'noopener' })
              .text('Open original')
          );
        }
      }
    };
  }

  function fetchBlobDownload(asset, onProgress) {
    var url = mediaUrl(asset, false);
    if (!url) return Promise.reject(new Error('This asset has no media URL'));
    return fetch(url, { mode: 'cors', credentials: 'omit' }).then(function (response) {
      if (!response.ok) throw new Error('Download HTTP ' + response.status);
      var headerTotal = Number(response.headers.get('Content-Length')) || Number(asset.sizeBytes) || 0;
      var type = response.headers.get('Content-Type') || asset.contentType || 'application/octet-stream';
      if (response.body && typeof response.body.getReader === 'function') {
        var reader = response.body.getReader();
        var chunks = [];
        var received = 0;
        function pump() {
          return reader.read().then(function (step) {
            if (step.done) return new Blob(chunks, { type: type });
            chunks.push(step.value);
            received += step.value.byteLength || step.value.length || 0;
            if (onProgress) onProgress(received, headerTotal);
            return pump();
          });
        }
        return pump().then(function (blob) {
          if (onProgress) onProgress(blob.size, headerTotal || blob.size);
          return blob;
        });
      }
      return response.blob().then(function (blob) {
        if (onProgress) onProgress(blob.size, headerTotal || blob.size);
        return blob;
      });
    }).then(function (blob) {
      var objectUrl = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = objectUrl;
      a.download = downloadName(asset);
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Keep the object URL alive for the manual "Download file" fallback
      // (browser download policy can block the automatic anchor click).
      setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 120000);
      return { objectUrl: objectUrl, fileName: downloadName(asset), size: blob.size };
    });
  }

  function downloadAsset(asset) {
    var card = createDownloadCard(asset);
    return fetchBlobDownload(asset, function (received, total) {
      if (card) card.update(received, total);
    }).then(function (result) {
      if (card) card.complete(result);
      return result;
    }).catch(function (error) {
      var url = mediaUrl(asset, false);
      if (url) {
        try { window.open(url, '_blank', 'noopener'); } catch (openError) { /* noop */ }
      }
      if (card) card.fail(error, url);
      throw error;
    });
  }

  function downloadSelected() {
    var selected = state.assets.filter(function (a) { return state.selectedIds.has(a.id); });
    if (!selected.length) {
      showToast('Select at least one asset first.', true);
      return;
    }
    var downloaded = 0;
    var fallback = 0;
    var chain = Promise.resolve();
    selected.forEach(function (asset) {
      chain = chain.then(function () {
        return downloadAsset(asset).then(function () {
          downloaded += 1;
        }, function () {
          fallback += 1;
        }).then(function () {
          return new Promise(function (resolve) { setTimeout(resolve, 250); });
        });
      });
    });
    chain.then(function () {
      if (downloaded && !fallback) showToast('Download triggered for ' + downloaded + ' original' + (downloaded === 1 ? '' : 's') + ' - see download cards');
      else if (downloaded) showToast('Download triggered for ' + downloaded + '; ' + fallback + ' fallback link' + (fallback === 1 ? '' : 's') + ' shown');
      else showToast('Could not auto-download; fallback link shown', true);
    });
  }

  // ---------------------------------------------------------------- advanced features
  function translateCaption() {
    var text = String($el.editCaption.val() || '').trim();
    if (!text) {
      setStatus($el.translateStatus, 'Add a caption before translating.', 'error');
      return;
    }
    setStatus($el.detailStatus, '');
    setStatus($el.insightsStatus, '');
    $el.insightsResult.empty().prop('hidden', true);
    if (!String(CFG.translateUrl || '').trim()) {
      setStatus($el.translateStatus, 'Set translateUrl in js/config.js first.', 'error');
      return;
    }
    var url = String(CFG.translateUrl).replace(/\/+$/, '') +
      '?text=' + encodeURIComponent(text) + '&to=' + encodeURIComponent($el.translateLang.val() || 'cy');
    $el.translateBtn.prop('disabled', true);
    setStatus($el.translateStatus, 'Translating...');
    $.ajax({ url: url, method: 'GET', headers: { Accept: 'application/json' }, timeout: 30000 })
      .done(function (data) {
        var payload = unwrap(data);
        var translated = payload && (payload.translatedText || payload.translation || (payload[0] && payload[0].translations && payload[0].translations[0] && payload[0].translations[0].text));
        if (!translated) throw new Error('Translator returned no text');
        $el.editCaption.val(translated);
        setStatus($el.translateStatus, 'Translated. Save to persist via UIPS.', 'success');
        showToast('Caption translated');
      })
      .fail(function (xhr, status, error) {
        setStatus($el.translateStatus, 'Translate failed: ' + (error || status), 'error');
      })
      .always(function () { $el.translateBtn.prop('disabled', false); });
  }

  function renderInsights(payload) {
    $el.insightsResult.empty();
    var phrases = payload && Array.isArray(payload.keyPhrases) ? payload.keyPhrases : [];
    var sentiment = String((payload && payload.sentiment) || 'neutral').toLowerCase();
    if (!['positive', 'neutral', 'negative'].includes(sentiment)) sentiment = 'neutral';
    var scores = payload && payload.confidenceScores ? payload.confidenceScores : {};
    var confidence = Math.round((Number(scores[sentiment]) || 0) * 100);
    $('<span class="insight-sentiment ' + sentiment + '"></span>')
      .text('Sentiment: ' + sentiment + (confidence > 0 ? ' · ' + confidence + '% confidence' : ''))
      .appendTo($el.insightsResult);
    phrases.slice(0, 10).forEach(function (phrase) {
      $('<button type="button" class="insight-chip"></button>')
        .attr('data-tag', phrase)
        .attr('title', 'Search gallery for this phrase')
        .text(phrase)
        .appendTo($el.insightsResult);
    });
    $el.insightsResult.prop('hidden', false);
  }

  function analyzeCaption() {
    if (!state.activeId) {
      setStatus($el.insightsStatus, 'Select an asset first.', 'error');
      return;
    }
    var text = String($el.editCaption.val() || '').trim();
    if (!text) {
      setStatus($el.insightsStatus, 'Add a caption before analyzing.', 'error');
      return;
    }
    if (!String(CFG.insightsUrl || '').trim()) {
      setStatus($el.insightsStatus, 'Set insightsUrl in js/config.js first.', 'error');
      return;
    }
    var url = String(CFG.insightsUrl).replace(/\/+$/, '') +
      '?text=' + encodeURIComponent(text) + '&language=en';
    $el.insightsBtn.prop('disabled', true);
    setStatus($el.insightsStatus, 'Analyzing caption with Azure AI Language…');
    $.ajax({ url: url, method: 'GET', headers: { Accept: 'application/json' }, timeout: 30000 })
      .done(function (data) {
        var payload = unwrap(data);
        if (!payload || !Array.isArray(payload.keyPhrases)) throw new Error('Language service returned no key phrases');
        renderInsights(payload);
        setStatus($el.insightsStatus, 'Analyzed. Click a key phrase to search the gallery.', 'success');
        showToast('Caption analyzed');
      })
      .fail(function (xhr, status, error) {
        var payload = unwrap(xhr.responseText || '');
        setStatus($el.insightsStatus, 'Analysis failed: ' + ((payload && payload.error) || error || status), 'error');
      })
      .always(function () { $el.insightsBtn.prop('disabled', false); });
  }

  function inspectAsset() {
    if (!state.activeId) {
      setStatus($el.detailStatus, 'Select an asset first.', 'error');
      return;
    }
    if (!String(CFG.inspectUrl || '').trim()) {
      setStatus($el.detailStatus, 'Set inspectUrl in js/config.js first.', 'error');
      return;
    }
    var asset = state.assets.filter(function (a) { return a.id === state.activeId; })[0];
    var beforeInspect = asset ? $.extend({}, asset) : null;
    var media = asset ? mediaUrl(asset, false) : '';
    if (!media) {
      setStatus($el.detailStatus, 'This asset has no media URL to inspect.', 'error');
      return;
    }
    $el.inspectBtn.prop('disabled', true);
    setStatus($el.detailStatus, 'Inspecting JPEG metadata...');
    var draft = {
      fileName: $el.editFileName.val(),
      caption: $el.editCaption.val(),
      status: $el.editStatus.val()
    };
    // Same Function + same UIPS write as the automatic post-upload path, so
    // width/height/size/contentType stay identical between automatic and manual
    // inspect. This writes metadata only; unsaved caption/status edits remain
    // unsaved until the user clicks Save.
    inspectAndPersist(asset).then(function (updated) {
      var index = state.assets.findIndex(function (a) { return a.id === state.activeId; });
      if (index >= 0) {
        state.assets[index] = updated;
        // Keep unsaved editor drafts in the form while syncing the stored
        // metadata numbers (width/height/size/contentType) from the inspector.
        renderDetail($.extend({}, updated, draft));
      }
      var changed = ['width', 'height', 'sizeBytes', 'contentType'].filter(function (field) {
        return beforeInspect && String(beforeInspect[field] === undefined ? '' : beforeInspect[field]) !== String(updated[field] === undefined ? '' : updated[field]);
      });
      var resultLine = 'Dimensions ' + updated.width + ' × ' + updated.height + ' px · ' + formatBytes(updated.sizeBytes) + ' · ' + (updated.contentType || 'image/jpeg') + ' - ' +
        (changed.length ? 'updated ' + changed.join(', ') + ' and saved via UIPS.' : 'matches saved metadata; re-saved via UIPS.');
      if ($el.inspectResultBody) $el.inspectResultBody.text(resultLine);
      if ($el.inspectWhen) $el.inspectWhen.text('Checked ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if ($el.inspectResult) $el.inspectResult.prop('hidden', false);
      setStatus($el.detailStatus, 'Inspector parsed ' + updated.width + '×' + updated.height + ' from JPEG SOF' + (changed.length ? '' : ' - matches saved metadata') + '; saved via UIPS.', 'success');
      showToast('Inspector: ' + updated.width + '×' + updated.height + ' verified');
      if ($el.inspectHistory) $el.inspectHistory.text('Activity trail: recording Inspector event…');
      recordActivity('inspect', beforeInspect, updated).then(function (saved) {
        if ($el.inspectHistory) {
          if (saved && saved.saved) {
            $el.inspectHistory.text('History: recorded as v' + saved.version + ' · ' + historyActionLabel('inspect') + '.');
          } else if (saved && saved.skipped) {
            $el.inspectHistory.text('History: no new version - values unchanged; Inspector re-checks only add a version when metadata changes.');
          } else {
            $el.inspectHistory.text('History: not recorded (Inspector still succeeded; see History status).');
          }
        }
        if (state.activeId) loadHistory(state.activeId);
      });
      loadAssets();
    }).catch(function (error) {
      if (/HTTP (409|412)/.test(error && error.message ? error.message : '')) {
        setStatus($el.detailStatus, 'This asset changed elsewhere. Reloading the latest version…', 'error');
        showToast('Asset changed elsewhere - reloaded latest version', true);
        selectAsset(state.activeId);
        return;
      }
      setStatus($el.detailStatus, 'Inspect failed: ' + (error && error.message ? error.message : 'request failed'), 'error');
    }).finally(function () {
      $el.inspectBtn.prop('disabled', false);
    });
  }

  function activeAsset() {
    return state.assets.filter(function (a) { return a.id === state.activeId; })[0] || state.currentDetail || null;
  }

  function qnaContextFor(asset) {
    // id + eventID let the QnA Function re-read the asset via RIPS and use
    // canonical stored metadata; these editor values are the fallback snapshot
    // (and preserve unsaved input if RIPS is unavailable).
    return {
      id: asset.id,
      eventID: currentEvent().id,
      fileName: String($el.editFileName.val() || asset.fileName || ''),
      caption: String($el.editCaption.val() || ''),
      status: String($el.editStatus.val() || asset.status || ''),
      width: Number(asset.width) || 0,
      height: Number(asset.height) || 0,
      sizeBytes: Number(asset.sizeBytes) || 0,
      contentType: asset.contentType || 'image/jpeg'
    };
  }

  function focusField(selector, selectText) {
    var node = document.querySelector(selector);
    if (!node) return;
    if (node.scrollIntoView) node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try {
      node.focus();
      if (selectText && typeof node.select === 'function') node.select();
    } catch (error) { /* noop */ }
  }

  function leaveModalAndGo(id) {
    var detail = document.getElementById('detailModal');
    if (detail && !detail.hidden) closeModal('detailModal');
    var target = document.getElementById(id);
    if (target && target.scrollIntoView) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function qnaActionFor(payload, asset, scope) {
    if (!payload || !payload.matched) return null;
    var id = Number(payload.id);
    var client = isClientView();
    if (scope === 'asset' && asset) {
      if (client) {
        // Client view: read/download/navigation only. Edit, translate, inspect,
        // delete-review and analyze actions are hidden; the API is unchanged.
        if ([15, 20, 1, 11].indexOf(id) !== -1) {
          return { label: 'Download original', run: function () {
            downloadAsset(asset).then(function () {
              showToast('Download triggered for ' + (asset.fileName || 'this photo') + ' - see download card');
            }).catch(function (error) {
              showToast('Download failed: ' + error.message, true);
            });
          }};
        }
        if ([2, 12, 13].indexOf(id) !== -1) {
          return { label: 'Open Access & privacy', run: function () { leaveModalAndGo('accessCard'); } };
        }
        return null;
      }
      switch (id) {
        case 15:
        case 20:
        case 1:
        case 11:
          return { label: 'Download original', run: function () {
            downloadAsset(asset).then(function () {
              showToast('Download triggered for ' + (asset.fileName || 'this photo') + ' - see download card');
            }).catch(function (error) {
              showToast('Download failed: ' + error.message, true);
            });
          }};
        case 16:
        case 3:
          return { label: 'Edit caption', run: function () { focusField('#editCaption', true); } };
        case 17:
        case 4:
          return { label: 'Translate caption', run: function () { translateCaption(); } };
        case 18:
        case 9:
          return { label: 'Inspect image now', run: function () { inspectAsset(); } };
        case 19:
        case 6:
          return { label: 'Review delete', run: openDeleteReview };
        case 5:
          return { label: 'Analyze caption now', run: function () { analyzeCaption(); } };
        case 2:
        case 12:
        case 13:
          return { label: 'Open Access & privacy', run: function () { leaveModalAndGo('accessCard'); } };
      }
    }
    // Gallery-help tasks (also sensible fallbacks when opened inside the lightbox).
    if ([1, 3, 4, 5, 6, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20].indexOf(id) !== -1) {
      return { label: 'Browse gallery', run: function () { leaveModalAndGo('gallerySection'); } };
    }
    if ([2, 12, 13].indexOf(id) !== -1) {
      return { label: 'Open Access & privacy', run: function () { leaveModalAndGo('accessCard'); } };
    }
    if (!client && [7, 8].indexOf(id) !== -1) {
      return { label: 'Open upload', run: function () { leaveModalAndGo('gallerySection'); openModal('uploadModal'); } };
    }
    return null;
  }

  function qnaVisibleSuggestions(scope) {
    var box = scope === 'asset' ? $el.assetFaqExamples : $('#helpCard .faq-examples');
    var seen = {};
    return box.find('.insight-chip').filter(function () {
      return this.getClientRects().length > 0;
    }).map(function () {
      return String($(this).attr('data-question') || '').trim();
    }).get().filter(function (q) {
      if (!q || seen[q]) return false;
      seen[q] = true;
      return true;
    });
  }

  function addQnaFollowups($answer, kind, label, questions, ui, asset, scope) {
    if (!questions || !questions.length) return;
    var $wrap = $('<div class="' + (kind === 'related' ? 'qna-related' : 'qna-suggestions') + '"></div>');
    $('<span class="qna-related-label"></span>').text(label).appendTo($wrap);
    questions.forEach(function (q) {
      $('<button type="button" class="insight-chip"></button>')
        .text(q)
        .on('click', function () {
          if (!ui || !ui.input) return;
          ui.input.val(q).trigger('input').focus();
          submitQna(q, ui, asset, scope);
        })
        .appendTo($wrap);
    });
    $wrap.appendTo($answer);
  }

  function renderQnaAnswer($answer, payload, asset, scope, question, ui) {
    $answer.empty();
    $('<div class="qna-answer-text"></div>').text(payload.answer).appendTo($answer);
    var score = Math.round((Number(payload.confidenceScore) || 0) * 100);
    var meta = payload.matched
      ? (scope === 'asset'
        ? 'Photo help · confidence ' + score + '% · ' + (payload.source || 'FrameHarbour Photo Help')
        : 'FAQ match · confidence ' + score + '% · ' + (payload.source || 'FrameHarbour FAQ'))
      : 'No strong FAQ match - showing the default answer';
    if (payload.contextual) meta += ' · uses ' + ((asset && asset.fileName) || 'selected photo');
    if (payload.verified) meta += ' · asset verified via RIPS';
    $('<div class="qna-meta"></div>').text(meta).appendTo($answer);
    var action = qnaActionFor(payload, asset, scope);
    if (action) {
      var $actions = $('<div class="qna-actions"></div>');
      $('<button type="button" class="btn btn-primary btn-sm"></button>')
        .text(action.label)
        .on('click', action.run)
        .appendTo($actions);
      $actions.appendTo($answer);
    } else if (isClientView() && scope === 'asset' && [3, 4, 5, 6, 9, 16, 17, 18, 19].indexOf(Number(payload.id)) !== -1) {
      $('<div class="qna-readonly-note"></div>')
        .text('Read-only client view: this action is available to the photographer.')
        .appendTo($answer);
    }
    var asked = String(question || '').trim().toLowerCase();
    if (payload.matched) {
      var related = (payload.questions || []).map(function (q) { return String(q || '').trim(); })
        .filter(function (q) { return q && q.toLowerCase() !== asked; })
        .slice(0, 3);
      addQnaFollowups($answer, 'related', 'Related questions', related, ui, asset, scope);
    } else {
      var suggestions = (ui && ui.suggestions ? ui.suggestions : []).filter(function (q) {
        return q && q.toLowerCase() !== asked;
      }).slice(0, 3);
      addQnaFollowups($answer, 'suggest', 'Try one of these', suggestions, ui, asset, scope);
      if (String(CFG.contactEmail || '').trim()) {
        var $contact = $('<div class="qna-suggestions"></div>');
        $('<span class="qna-related-label"></span>').text('Still stuck?').appendTo($contact);
        $('<a class="qna-contact"></a>')
          .attr('href', 'mailto:' + String(CFG.contactEmail).trim() + '?subject=' + encodeURIComponent('FrameHarbour help request'))
          .text('Email the photographer')
          .on('click', function (event) {
            // Keep the real mailto href for no-JS/right-click, but open a
            // visible dialog first: a machine without a default mail app
            // otherwise gives no reaction at all.
            event.preventDefault();
            openContactDialog({
              subject: scope === 'asset' ? 'FrameHarbour photo help request' : 'FrameHarbour help request',
              body: (question ? 'My question: ' + question + '\n\n' : '') + (asset ? 'Photo: ' + (asset.fileName || '') : '')
            });
          })
          .appendTo($contact);
        $contact.appendTo($answer);
      }
    }
    $answer.prop('hidden', false);
  }

  function submitQna(question, ui, asset, scope) {
    question = String(question || '').trim();
    if (!question) {
      setStatus(ui.status, 'Type a question first.', 'error');
      if (ui.input) ui.input.focus();
      return;
    }
    if (!String(CFG.qnaUrl || '').trim()) {
      setStatus(ui.status, 'Set qnaUrl in js/config.js first.', 'error');
      return;
    }
    if (ui.btn.prop('disabled')) return;
    if ($el.toastArea) $el.toastArea.empty();
    var url = String(CFG.qnaUrl).replace(/\/+$/, '') + '?question=' + encodeURIComponent(question);
    if (asset) url += '&context=' + encodeURIComponent(JSON.stringify(qnaContextFor(asset)));
    ui.btn.prop('disabled', true).text('Asking…');
    ui.answer.attr('aria-busy', 'true');
    setStatus(ui.status, scope === 'asset' ? 'Looking for help with this photo…' : 'Searching the FrameHarbour FAQ…');
    $.ajax({ url: url, method: 'GET', headers: { Accept: 'application/json' }, timeout: 30000 })
      .done(function (data) {
        try {
          var payload = unwrap(data);
          if (!payload || !payload.answer) throw new Error('FAQ returned no answer');
          renderQnaAnswer(ui.answer, payload, asset, scope, question, ui);
          setStatus(ui.status,
            payload.matched ? (scope === 'asset' ? 'Answered using this photo.' : 'Answered from the FAQ.') : 'No strong match; contact the photographer for help.',
            payload.matched ? 'success' : 'notice');
        } catch (error) {
          setStatus(ui.status, 'Question failed: ' + error.message, 'error');
        }
      })
      .fail(function (xhr, status, error) {
        var payload = unwrap(xhr.responseText || '');
        ui.answer.empty().prop('hidden', true);
        setStatus(ui.status, 'Question failed: ' + ((payload && payload.error) || error || status), 'error');
      })
      .always(function () {
        ui.btn.prop('disabled', false).text('Ask');
        ui.answer.attr('aria-busy', 'false');
      });
  }

  function askQuestion(event) {
    if (event) event.preventDefault();
    submitQna($el.qnaQuestion.val(), {
      btn: $el.qnaBtn,
      status: $el.qnaStatus,
      answer: $el.qnaAnswer,
      input: $el.qnaQuestion,
      suggestions: qnaVisibleSuggestions('gallery')
    }, null, 'gallery');
  }

  function askPhotoQuestion(event) {
    if (event) event.preventDefault();
    var asset = activeAsset();
    if (!asset) {
      setStatus($el.assetFaqStatus, 'Select a photo first.', 'error');
      return;
    }
    submitQna($el.assetFaqQuestion.val(), {
      btn: $el.assetFaqBtn,
      status: $el.assetFaqStatus,
      answer: $el.assetFaqAnswer,
      input: $el.assetFaqQuestion,
      suggestions: qnaVisibleSuggestions('asset')
    }, asset, 'asset');
  }

  function switchEvent(id) {
    if (!id || id === state.eventId) return;
    if (!eventList().some(function (e) { return e.id === id; })) return;
    var detail = document.getElementById('detailModal');
    if (detail && !detail.hidden) closeModal('detailModal');
    state.eventId = id;
    state.activeId = null;
    state.currentDetail = null;
    state.assets = [];
    state.selectedIds.clear();
    state.selectMode = false;
    state.filter = 'all';
    state.visibleCount = PAGE_SIZE;
    try {
      var url = new URL(location.href);
      url.searchParams.set('event', id);
      url.hash = '';
      history.replaceState(null, '', url.pathname + url.search);
    } catch (error) { /* noop */ }
    var select = document.getElementById('eventSelect');
    if (select) select.value = id;
    renderEventHeader();
    renderGallery();
    renderSelection();
    loadAssets();
    showToast('Switched to ' + (currentEvent().name || id));
  }

  function copyGalleryLink() {
    var url = clientGalleryUrl();
    function fallback() {
      var area = document.createElement('textarea');
      area.value = url;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.focus();
      area.select();
      try { area.setSelectionRange(0, area.value.length); } catch (error) { /* noop */ }
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      document.body.removeChild(area);
      return ok;
    }
    function done(ok) {
      showToast(ok ? 'Client gallery link copied' : 'Could not copy client link - copy the address bar URL', !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(function () { done(true); }).catch(function () { done(fallback()); });
    } else {
      done(fallback());
    }
  }

  function openContactDialog(options) {
    options = options || {};
    var contact = String(CFG.contactEmail || '').trim();
    if (!contact) {
      showToast('Contact email is not configured', true);
      return;
    }
    var subject = options.subject || 'FrameHarbour access request';
    var body = options.body || '';
    var mailto = 'mailto:' + contact + '?subject=' + encodeURIComponent(subject);
    if (body) mailto += '&body=' + encodeURIComponent(body);
    $('#contactEmailValue').val(contact);
    $('#contactMailto').attr('href', mailto);
    $('#contactStatus').text('').removeClass('error success notice');
    openModal('contactModal');
  }

  function copyContactEmail() {
    var contact = String(CFG.contactEmail || '').trim();
    if (!contact) return;
    function fallback() {
      var area = document.createElement('textarea');
      area.value = contact;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.focus();
      area.select();
      try { area.setSelectionRange(0, area.value.length); } catch (error) { /* noop */ }
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      document.body.removeChild(area);
      return ok;
    }
    function done(ok) {
      var message = ok ? 'Email address copied: ' + contact : 'Could not copy automatically - the address is selected; press Ctrl+C (or long-press to copy).';
      var field = document.getElementById('contactEmailValue');
      if (field) {
        try { field.focus(); field.select(); } catch (error) { /* noop */ }
      }
      setStatus($('#contactStatus'), message, ok ? 'success' : 'error');
      showToast(ok ? 'Email address copied' : 'Could not copy email address', !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(contact).then(function () { done(true); }).catch(function () { done(fallback()); });
    } else {
      done(fallback());
    }
  }

  // ---------------------------------------------------------------- events
  function bindEvents() {
    $(window).on('hashchange', function () {
      var hash = location.hash;
      if (hash === '#gallerySection' || hash === '#accessCard' || hash === '#helpCard') {
        $('.main-nav a').removeClass('active').filter(function () {
          return this.getAttribute('href') === hash;
        }).addClass('active');
      }
    });
    $('#refreshBtn').on('click', loadAssets);
    $('#eventSelect').on('change', function () { switchEvent(String(this.value || '')); });
    $('#copyLinkBtn').on('click', copyGalleryLink);
    $('[data-open-upload]').on('click', function (event) {
      event.preventDefault();
      if ($el.fileInput && $el.fileInput[0]) $el.fileInput[0].value = '';
      $('#filePickSummary').text('No files selected');
      setStatus($el.uploadStatus, '');
      openModal('uploadModal');
    });
    $('#detailClose').on('click', function () { closeModal('detailModal'); });
    if ($el.historyPanel && $el.historyPanel.length) {
      $el.historyPanel.on('toggle', function () {
        if (!this.open || !state.activeId) return;
        if (state.historyError || (!state.historyLoadingId && state.historyLoadedId !== state.activeId)) {
          loadHistory(state.activeId);
        }
      });
    }
    if ($el.downloadReportBtn && $el.downloadReportBtn.length) {
      $el.downloadReportBtn.on('click', downloadReport);
    }
    if ($el.askHelpBtn && $el.askHelpBtn.length) {
      $el.askHelpBtn.on('click', function () {
        var target = document.getElementById('helpCard');
        if (location.hash !== '#helpCard') location.hash = '#helpCard';
        if (target && target.scrollIntoView) {
          var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
        setTimeout(function () {
          var input = document.getElementById('qnaQuestion');
          if (input) { try { input.focus({ preventScroll: true }); } catch (error) { input.focus(); } }
        }, 450);
      });
    }
    $('#uploadClose').on('click', function () { closeModal('uploadModal'); });
    $('#cancelDeleteBtn, #deleteReviewClose').on('click', cancelDeleteReview);
    $('#confirmDeleteBtn').on('click', confirmDeleteAsset);
    $('#contactClose, #contactCloseBtn').on('click', function () { closeModal('contactModal'); });
    $('#copyContactEmail').on('click', copyContactEmail);
    $('#contactMailto').on('click', function () {
      setStatus($('#contactStatus'), 'Opening your email app… If nothing happens, copy the address above.', 'notice');
    });
    $('.modal-shade').on('click', function () {
      closeModal(String($(this).attr('data-close-modal') || ''));
    });
    $(document).on('keydown', function (event) {
      if (event.key === 'Tab') {
        var $openModals = $('.modal:not([hidden])');
        if (!$openModals.length) return;
        var modal = $openModals.last().get(0);
        var focusables = $(modal)
          .find('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
          .filter(function () { return this.offsetParent !== null && !this.hidden; })
          .get();
        if (!focusables.length) {
          event.preventDefault();
          return;
        }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (event.shiftKey) {
          if (document.activeElement === first || !modal.contains(document.activeElement)) {
            event.preventDefault();
            try { last.focus(); } catch (error) { /* noop */ }
          }
        } else if (document.activeElement === last || !modal.contains(document.activeElement)) {
          event.preventDefault();
          try { first.focus(); } catch (error) { /* noop */ }
        }
        return;
      }
      if (event.key !== 'Escape') return;
      var contactDialog = document.getElementById('contactModal');
      var deleteDialog = document.getElementById('deleteModal');
      var detail = document.getElementById('detailModal');
      var upload = document.getElementById('uploadModal');
      if (contactDialog && !contactDialog.hidden) closeModal('contactModal');
      else if (deleteDialog && !deleteDialog.hidden) closeModal('deleteModal');
      else if (detail && !detail.hidden) closeModal('detailModal');
      else if (upload && !upload.hidden) closeModal('uploadModal');
    });
    $el.loadMoreBtn.on('click', function () {
      state.visibleCount += PAGE_SIZE;
      renderGallery();
    });
    $el.search.on('input', function () { state.visibleCount = PAGE_SIZE; renderGallery(); });
    $el.sort.on('change', function () { state.sort = this.value; state.visibleCount = PAGE_SIZE; renderGallery(); });
    $el.selectModeBtn.on('click', function () {
      state.selectMode = !state.selectMode;
      if (!state.selectMode) {
        state.selectedIds.clear();
        $el.gallery.find('.asset-check').prop('checked', false);
      }
      renderSelection();
    });
    $el.gridBtn.on('click', function () {
      state.view = 'grid';
      $el.gallery.removeClass('list-view');
      $el.gridBtn.addClass('active').attr('aria-pressed', 'true');
      $el.listBtn.removeClass('active').attr('aria-pressed', 'false');
    });
    $el.listBtn.on('click', function () {
      state.view = 'list';
      $el.gallery.addClass('list-view');
      $el.listBtn.addClass('active').attr('aria-pressed', 'true');
      $el.gridBtn.removeClass('active').attr('aria-pressed', 'false');
    });
    $el.gallery.on('click', '[data-open]', function () {
      selectAsset(String($(this).attr('data-open')));
    });
    $el.gallery.on('change', '.asset-check', function () {
      var id = String($(this).attr('data-id'));
      if (this.checked) state.selectedIds.add(id); else state.selectedIds.delete(id);
      renderSelection();
    });
    $el.gallery.on('click', '.asset-download[data-download]', function (event) {
      event.preventDefault();
      var id = String($(this).attr('data-download'));
      var asset = state.assets.filter(function (a) { return a.id === id; })[0];
      if (!asset) return;
      downloadAsset(asset).then(function () {
        showToast('Download triggered for ' + (asset.fileName || 'original') + ' - see download card');
      }).catch(function () {
        showToast('Download failed - see the download card for a fallback link', true);
      });
    });
    $('#clearSelection').on('click', function () {
      state.selectedIds.clear();
      $el.gallery.find('.asset-check').prop('checked', false);
      renderSelection();
    });
    $('#downloadSelected').on('click', downloadSelected);
    $el.uploadForm.on('submit', uploadAsset);
    var uploadCard = document.getElementById('uploadCard');
    var uploadDrop = document.getElementById('uploadDrop');
    ['dragenter', 'dragover'].forEach(function (name) {
      uploadDrop.addEventListener(name, function (event) {
        event.preventDefault();
        event.stopPropagation();
        uploadCard.classList.add('dragging');
      });
    });
    uploadCard.addEventListener('dragleave', function (event) {
      if (!uploadCard.contains(event.relatedTarget)) uploadCard.classList.remove('dragging');
    });
    uploadCard.addEventListener('drop', function (event) {
      event.preventDefault();
      uploadCard.classList.remove('dragging');
      if ($el.uploadBtn.prop('disabled')) return;
      var files = event.dataTransfer && event.dataTransfer.files
        ? Array.prototype.slice.call(event.dataTransfer.files)
        : [];
      if (files.length) {
        $('#filePickSummary').text(files.map(function (f) { return f.name; }).join(', '));
        uploadFiles(files);
      }
    });
    $el.fileInput.on('change', function () {
      var files = this.files ? Array.prototype.slice.call(this.files) : [];
      $('#filePickSummary').text(files.length ? files.map(function (f) { return f.name; }).join(', ') : 'No files selected');
    });
    $el.editCaption.on('input', function () {
      setStatus($el.detailStatus, '');
      setStatus($el.translateStatus, '');
      setStatus($el.insightsStatus, '');
      $el.insightsResult.empty().prop('hidden', true);
    });
    $el.editFileName.on('input', function () { setStatus($el.detailStatus, ''); });
    $el.editStatus.on('change', function () { setStatus($el.detailStatus, ''); });
    $el.saveAssetBtn.on('click', saveAsset);
    $el.deleteAssetBtn.on('click', openDeleteReview);
    $el.translateBtn.on('click', translateCaption);
    $el.insightsBtn.on('click', analyzeCaption);
    $el.insightsResult.on('click', '.insight-chip', function () {
      var tag = String($(this).attr('data-tag') || '').trim();
      if (!tag) return;
      $el.search.val(tag);
      var allTab = document.querySelector('.tab[data-filter="all"]');
      if (allTab) allTab.click();
      var gallery = document.getElementById('gallerySection');
      if (gallery && gallery.scrollIntoView) gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast('Filtered gallery by "' + tag + '"');
    });
    $el.inspectBtn.on('click', inspectAsset);
    $el.qnaForm.on('submit', askQuestion);
    $el.faqExamples.on('click', '[data-question]', function () {
      $el.qnaQuestion.val(String($(this).attr('data-question') || ''));
      $el.qnaForm.trigger('submit');
    });
    $el.assetFaqForm.on('submit', askPhotoQuestion);
    $el.assetFaqExamples.on('click', '[data-question]', function () {
      $el.assetFaqQuestion.val(String($(this).attr('data-question') || ''));
      $el.assetFaqForm.trigger('submit');
    });

    var contact = String(CFG.contactEmail || '').trim();
    if (contact) {
      var mailto = 'mailto:' + contact + '?subject=' + encodeURIComponent('FrameHarbour access request');
      $el.contact.attr('href', mailto).prop('hidden', false);
      $el.footerContact.attr('href', mailto);
      $el.footerContactWrap.prop('hidden', false);
      $el.contact.on('click', function (event) {
        event.preventDefault();
        openContactDialog({ subject: 'FrameHarbour access request' });
      });
      $el.footerContact.on('click', function (event) {
        event.preventDefault();
        openContactDialog({ subject: 'FrameHarbour access request' });
      });
    } else {
      // No configured contact: hide the mail action instead of showing a
      // button that only produces a configuration toast.
      $el.contact.prop('hidden', true);
      $el.footerContactWrap.prop('hidden', true);
    }

    $('.main-nav a').on('click', function () {
      $('.main-nav a').removeClass('active');
      $(this).addClass('active');
    });

    document.querySelectorAll('.tab').forEach(function (button) {
      button.addEventListener('click', function () {
        document.querySelectorAll('.tab').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        this.classList.add('active');
        this.setAttribute('aria-selected', 'true');
        state.filter = this.getAttribute('data-filter') || 'all';
        state.visibleCount = PAGE_SIZE;
        renderGallery();
      });
    });
  }

  function configProblems() {
    var problems = [];
    var urls = Object.keys(CFG.endpoints || {}).map(function (k) { return String(CFG.endpoints[k] || ''); });
    if (!urls.length || urls.some(function (u) { return !u || u.indexOf('REPLACE') !== -1; })) {
      problems.push('One or more endpoint URLs are placeholders.');
    }
    var localPage = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
    if (!localPage && urls.some(function (u) { return /localhost|127\.0\.0\.1/i.test(u); })) {
      problems.push('The deployed page is still pointing at localhost. Replace js/config.js endpoints with Azure Logic App URLs.');
    }
    if (!CFG.event || !CFG.event.id) problems.push('event.id is missing in js/config.js.');
    return problems;
  }

  // ---------------------------------------------------------------- boot
  $(function () {
    cacheEls();
    initEvent();
    applyViewMode();
    if (!CFG.event || !CFG.event.id) {
      showToast('Set event.id in js/config.js before uploading.', true);
    }
    // Developer-only guard: the live site needs a read SAS in config, so never
    // show this warning to gallery visitors on the deployed hostname.
    if (String(CFG.mediaSas || '').trim() && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
      showToast('mediaSas is set in config.js; keep it out of source control.', true);
    }
    var problems = configProblems();
    if (problems.length) {
      showToast(problems[0], true);
      $el.galleryStatus.text(problems.join(' '));
    }
    bindEvents();
    renderEventHeader();
    renderDetail(null);
    loadAssets();
    var hashAsset = /^#asset=(.+)$/.exec(location.hash || '');
    if (hashAsset) selectAsset(decodeURIComponent(hashAsset[1]));
  });
})(jQuery);
