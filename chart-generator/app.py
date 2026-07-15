import io
import base64
from flask import Flask, request, jsonify, render_template
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate_chart():
    code = request.json.get('code', '')
    if not code:
        return jsonify({'error': 'No code provided'}), 400

    # SECURITY WARNING: Executing arbitrary code is dangerous.
    # This should only be used in a trusted environment.
    
    local_scope = {}
    try:
        # Provide matplotlib.pyplot as plt in the execution scope
        exec(code, {'plt': plt}, local_scope)
        
        fig = local_scope.get('fig')

        if fig and isinstance(fig, plt.Figure):
            buf = io.BytesIO()
            fig.savefig(buf, format='png', bbox_inches='tight', pad_inches=0.5)
            plt.close(fig)
            buf.seek(0)
            img_str = base64.b64encode(buf.read()).decode('utf-8')
            return jsonify({'image': img_str})
        else:
            return jsonify({'error': 'No valid Matplotlib figure object named \'fig\' was found in the executed code.'}), 400

    except Exception as e:
        return jsonify({'error': f'Error executing code: {e}'}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5002)
