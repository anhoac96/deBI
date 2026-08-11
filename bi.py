import dash
from dash import dcc, html
import plotly.express as px
import pandas as pd

# Dữ liệu mẫu
df = pd.DataFrame({
    'Model': ['A', 'B', 'C', 'A', 'B', 'C'],
    'Quantity': [10, 15, 20, 12, 18, 25],
    'Profit': [200, 300, 500, 250, 400, 550]
})

# Tính toán các chỉ số
total_profit = df['Profit'].sum()
total_quantity = df['Quantity'].sum()
avg_quantity = df['Quantity'].mean()

# Biểu đồ cột: Số lượng bán theo model
bar_chart = px.bar(
    df.groupby('Model', as_index=False)['Quantity'].sum(),
    x='Model', y='Quantity',
    title='Quantity Sold by Model'
)

# Khởi tạo Dash app
app = dash.Dash(__name__)
app.layout = html.Div([
    html.H1("Sales Dashboard", style={'textAlign': 'center'}),
    
    html.Div([
        html.Div(f"Tổng lợi nhuận: ${total_profit}", style={'fontSize': 20}),
        html.Div(f"Tổng số lượng đã bán: {total_quantity}", style={'fontSize': 20}),
        html.Div(f"Số lượng bán trung bình: {avg_quantity:.2f}", style={'fontSize': 20}),
    ], style={'display': 'flex', 'justifyContent': 'space-around'}),
    
    dcc.Graph(figure=bar_chart)
])

if __name__ == "__main__":
    app.run_server(debug=True)
