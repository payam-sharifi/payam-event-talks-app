import os
import re
import urllib.request
import xml.etree.ElementTree as ET
import datetime
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Cache for the parsed notes
feed_cache = {
    "data": None,
    "last_fetched": None
}

def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
    )
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    parsed_items = []
    item_id_counter = 1
    
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text.strip()
        link_el = entry.find("atom:link[@rel='alternate']", ns)
        link_href = link_el.attrib.get('href', '') if link_el is not None else ''
        content_el = entry.find('atom:content', ns)
        content_html = content_el.text if content_el is not None else ''
        
        # Split by h3 headers to get individual updates
        parts = re.split(r'<h3>(.*?)</h3>', content_html)
        if len(parts) <= 1:
            # No h3 headers, just take the whole content
            soup = BeautifulSoup(content_html, 'html.parser')
            text_content = soup.get_text(" ", strip=True)
            parsed_items.append({
                "id": f"bq-{item_id_counter}",
                "date": date_str,
                "category": "General",
                "html": content_html,
                "text": text_content,
                "link": link_href
            })
            item_id_counter += 1
        else:
            # We have header and content pairs
            # Index 0 is content before first h3 (usually empty)
            i = 1
            while i < len(parts):
                category = parts[i].strip()
                html_snippet = parts[i+1] if i+1 < len(parts) else ''
                
                soup = BeautifulSoup(html_snippet, 'html.parser')
                text_content = soup.get_text(" ", strip=True)
                
                # Replace multiple spaces/newlines with a single space
                text_content = re.sub(r'\s+', ' ', text_content).strip()
                
                parsed_items.append({
                    "id": f"bq-{item_id_counter}",
                    "date": date_str,
                    "category": category,
                    "html": html_snippet.strip(),
                    "text": text_content,
                    "link": link_href
                })
                item_id_counter += 1
                i += 2
                
    return parsed_items

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    if force_refresh or feed_cache["data"] is None:
        try:
            parsed_items = fetch_and_parse_feed()
            feed_cache["data"] = parsed_items
            feed_cache["last_fetched"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        except Exception as e:
            return jsonify({"error": str(e)}), 500
            
    return jsonify({
        "items": feed_cache["data"],
        "last_fetched": feed_cache["last_fetched"]
    })

if __name__ == '__main__':
    # Bind to localhost
    app.run(debug=True, host='127.0.0.1', port=5000)
