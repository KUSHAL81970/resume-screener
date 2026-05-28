from flask import Flask, request, jsonify
from flask_cors import CORS
import PyPDF2
import io
import re
import json
import math
from collections import Counter

app = Flask(__name__)
CORS(app)

# ─────────────────────────────────────────────
#  NLP UTILITIES  (no NLTK dependency)
# ─────────────────────────────────────────────

STOPWORDS = {
    'a','an','the','and','or','but','in','on','at','to','for','of','with',
    'is','was','are','were','be','been','being','have','has','had','do',
    'does','did','will','would','could','should','may','might','shall',
    'i','me','my','we','our','you','your','he','she','it','they','them',
    'this','that','these','those','not','no','nor','so','yet','both',
    'either','neither','as','if','while','although','because','since',
    'from','by','about','through','during','before','after','above',
    'below','between','into','out','up','down','over','under','again',
    'then','once','here','there','when','where','why','how','all','each',
    'every','few','more','most','other','some','such','than','too','very',
    'just','can','also','its','their','his','her','who','which','what',
    'any','one','two','three','per','etc','eg','ie','via','vs'
}

def tokenize(text):
    """Simple regex tokenizer — no NLTK needed."""
    text = text.lower()
    tokens = re.findall(r'\b[a-z][a-z0-9\+\#\.]*\b', text)
    return [t for t in tokens if t not in STOPWORDS and len(t) > 1]

def extract_text_from_pdf(pdf_bytes):
    """Extract raw text from PDF bytes."""
    try:
        reader = PyPDF2.PdfReader(io.BytesIO(pdf_bytes))
        pages = []
        for page in reader.pages:
            t = page.extract_text()
            if t:
                pages.append(t)
        return '\n'.join(pages)
    except Exception as e:
        return ''

def normalize_keyword(kw):
    return kw.strip().lower()

def keyword_match_score(text, keywords):
    """
    Returns a dict with:
      - score: weighted TF-based relevance score (0–100)
      - matched: list of matched keywords
      - missing: list of missing keywords
      - keyword_details: {kw: {count, present}}
    """
    text_lower = text.lower()
    tokens = tokenize(text)
    token_freq = Counter(tokens)
    total_tokens = max(len(tokens), 1)

    matched = []
    missing = []
    keyword_details = {}

    for kw in keywords:
        kw_norm = normalize_keyword(kw)
        # Exact phrase match
        phrase_count = len(re.findall(re.escape(kw_norm), text_lower))
        # Also count individual tokens for multi-word keywords
        token_count = min([token_freq.get(t, 0) for t in kw_norm.split()] or [0])
        count = max(phrase_count, token_count)

        keyword_details[kw] = {'count': count, 'present': count > 0}
        if count > 0:
            matched.append(kw)
        else:
            missing.append(kw)

    if not keywords:
        return {'score': 0, 'matched': [], 'missing': [], 'keyword_details': {}}

    # Weighted score:
    # - presence score: % of keywords found
    # - density bonus: how often they appear
    presence_score = len(matched) / len(keywords)

    density_score = 0
    for kw in matched:
        kw_norm = normalize_keyword(kw)
        count = keyword_details[kw]['count']
        tf = count / total_tokens
        density_score += min(tf * 500, 1.0)   # cap per keyword
    density_score = density_score / len(keywords) if keywords else 0

    raw = 0.75 * presence_score + 0.25 * density_score
    score = round(raw * 100, 1)

    return {
        'score': score,
        'matched': matched,
        'missing': missing,
        'keyword_details': keyword_details
    }

def extract_sections(text):
    """Heuristically find resume sections."""
    section_headers = [
        'education', 'experience', 'skills', 'projects', 'certifications',
        'achievements', 'summary', 'objective', 'work experience',
        'technical skills', 'professional experience', 'internship',
        'publications', 'languages', 'hobbies', 'awards'
    ]
    found = []
    text_lower = text.lower()
    for h in section_headers:
        if re.search(r'\b' + re.escape(h) + r'\b', text_lower):
            found.append(h.title())
    return found

def extract_contact_info(text):
    """Extract email and phone from resume text."""
    emails = re.findall(r'[\w.+-]+@[\w-]+\.[a-z]{2,}', text.lower())
    phones = re.findall(r'(?:\+91[-\s]?)?[6-9]\d{9}|\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    return {
        'email': emails[0] if emails else None,
        'phone': phones[0] if phones else None
    }

def extract_name_guess(text):
    """Try to guess candidate name from first few lines."""
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    for line in lines[:5]:
        # Name lines: short, mostly letters, no special chars
        if re.match(r'^[A-Za-z][A-Za-z\s\.]{2,40}$', line) and len(line.split()) <= 5:
            return line.title()
    return 'Unknown'

def word_cloud_data(text, top_n=30):
    """Return top N non-stopword tokens for word cloud."""
    tokens = tokenize(text)
    freq = Counter(tokens)
    return [{'word': w, 'count': c} for w, c in freq.most_common(top_n) if len(w) > 2]


# ─────────────────────────────────────────────
#  API ROUTES
# ─────────────────────────────────────────────

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'version': '1.0.0'})


@app.route('/api/screen', methods=['POST'])
def screen_resumes():
    """
    Expects multipart/form-data:
      - files[]:  one or more PDF files
      - keywords: JSON string of keyword list e.g. ["Python","Java","SQL"]
      - min_score: float threshold (default 50)
    """
    if 'files[]' not in request.files:
        return jsonify({'error': 'No files uploaded'}), 400

    raw_keywords = request.form.get('keywords', '[]')
    try:
        keywords = json.loads(raw_keywords)
        if not isinstance(keywords, list):
            raise ValueError
        keywords = [k.strip() for k in keywords if k.strip()]
    except Exception:
        return jsonify({'error': 'Invalid keywords format'}), 400

    min_score = float(request.form.get('min_score', 40))
    files = request.files.getlist('files[]')

    results = []
    for f in files:
        if not f.filename.lower().endswith('.pdf'):
            results.append({
                'filename': f.filename,
                'error': 'Not a PDF file',
                'score': 0,
                'status': 'error'
            })
            continue

        pdf_bytes = f.read()
        text = extract_text_from_pdf(pdf_bytes)

        if not text.strip():
            results.append({
                'filename': f.filename,
                'error': 'Could not extract text (scanned PDF?)',
                'score': 0,
                'status': 'error'
            })
            continue

        analysis = keyword_match_score(text, keywords)
        contact = extract_contact_info(text)
        sections = extract_sections(text)
        name = extract_name_guess(text)
        wc = word_cloud_data(text, 20)
        word_count = len(tokenize(text))

        status = 'selected' if analysis['score'] >= min_score else 'rejected'

        results.append({
            'filename': f.filename,
            'candidate_name': name,
            'email': contact['email'],
            'phone': contact['phone'],
            'score': analysis['score'],
            'matched_keywords': analysis['matched'],
            'missing_keywords': analysis['missing'],
            'keyword_details': analysis['keyword_details'],
            'sections_found': sections,
            'word_count': word_count,
            'word_cloud': wc,
            'status': status,
            'error': None
        })

    # Sort: selected first, then by score desc
    results.sort(key=lambda x: (-int(x['status'] == 'selected'), -x['score']))

    summary = {
        'total': len(results),
        'selected': sum(1 for r in results if r['status'] == 'selected'),
        'rejected': sum(1 for r in results if r['status'] == 'rejected'),
        'errors': sum(1 for r in results if r['status'] == 'error'),
        'avg_score': round(
            sum(r['score'] for r in results if r['status'] != 'error') /
            max(1, sum(1 for r in results if r['status'] != 'error')), 1
        )
    }

    return jsonify({'summary': summary, 'results': results})


@app.route('/api/export', methods=['POST'])
def export_results():
    """Return CSV of results."""
    data = request.json
    results = data.get('results', [])
    rows = ['Rank,Candidate,Email,Phone,Score,Status,Matched Keywords,Missing Keywords,File']
    for i, r in enumerate(results, 1):
        matched = '; '.join(r.get('matched_keywords', []))
        missing = '; '.join(r.get('missing_keywords', []))
        rows.append(
            f"{i},{r.get('candidate_name','')},{r.get('email','')},{r.get('phone','')},"
            f"{r.get('score',0)},{r.get('status','')},\"{matched}\",\"{missing}\","
            f"{r.get('filename','')}"
        )
    return '\n'.join(rows), 200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=screening_results.csv'
    }


if __name__ == '__main__':
    app.run(debug=True, port=5000)
