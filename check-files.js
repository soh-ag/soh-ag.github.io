/*
 * check-files.js: সাইটের ফাইলগুলো সব নতুন সংস্করণের কি না দেখে। কোনোটি পুরোনো বা না থাকলে পাতার ওপরে একটি হলুদ বার্তা দেয়,
 * যাতে "অ্যানিমেশন আসছে না" ধরনের নীরব সমস্যা ধরা যায়।
 * ব্যবহার: <script src="check-files.js" data-need="content-core,sarf-core,sarf-anim,word-view,arkb"></script> (বাকি স্ক্রিপ্টের পরে)
 */
(function () {
  var cur = document.currentScript, need = ((cur && cur.getAttribute('data-need')) || '').split(',');
  var TESTS = {
    'content-core': function () { return window.ContentCore && ContentCore.normType && ContentCore.parseDialogue; },
    'sarf-core': function () { return window.SarfCore && SarfCore.storyData && SarfCore.analyzeNoun; },
    'sarf-anim': function () { return window.SarfAnim && SarfAnim.story && SarfAnim.inject; },
    'word-view': function () { return window.WordView && WordView.buildAnim && WordView.resolve; },
    'arkb': function () { return window.ArKb && ArKb.mount; },
    'grid': function () { return window.Grid && Grid.mount; }
  };
  window.addEventListener('DOMContentLoaded', function () {
    var bad = need.filter(function (n) { n = n.trim(); return n && TESTS[n] && !TESTS[n](); });
    if (!bad.length) return;
    var d = document.createElement('div');
    d.setAttribute('role', 'alert');
    d.style.cssText = 'background:#fff4e5;border:1.5px solid #f1c48a;color:#92400e;border-radius:12px;padding:10px 14px;margin:10px 16px;font:14.5px/1.6 sans-serif';
    d.textContent = 'সাইটের কিছু ফাইল পুরোনো বা নেই: ' + bad.map(function (n) { return n.trim() + '.js'; }).join(', ') + '। ফাইলগুলো আপলোড করে কিবোর্ডে Ctrl+F5 চাপুন (ফোনে ব্রাউজারের ক্যাশ মুছুন)।';
    document.body.insertBefore(d, document.body.firstChild);
  });
})();
