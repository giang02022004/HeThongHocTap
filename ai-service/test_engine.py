import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from recommendation_engine import HybridRecommendationEngine

e = HybridRecommendationEngine()

user = {
    'id': 1, 'username': 'cong_nhan_a', 'level': 'Co ban',
    'interests': 'Han dien an toan', 'skills': 'may mac',
    'job': 'Cong nhan', 'goals': 'nang cao ky nang'
}
skill_scores = {
    'Han': 35.0,
    'An toan lao dong': None,
    'May mac': 78.0
}
courses = [
    {'id': 10, 'title': 'Ky thuat Han co ban',       'description': 'Hoc han dien, han tig', 'level': 'Co ban', 'category': 'Han',              'imageUrl': ''},
    {'id': 11, 'title': 'An toan lao dong nha may',  'description': 'Phong chong tai nan',    'level': 'Co ban', 'category': 'An toan lao dong', 'imageUrl': ''},
    {'id': 12, 'title': 'Ky nang so may tinh',       'description': 'Su dung may tinh van phong', 'level': 'Co ban', 'category': 'Ky nang so',  'imageUrl': ''},
    {'id': 13, 'title': 'Lap trinh Python co ban',   'description': 'Ngon ngu Python',        'level': 'Co ban', 'category': 'CNTT',             'imageUrl': ''},
    {'id': 14, 'title': 'Ky nang Giao tiep',         'description': 'Thuyet trinh va giao tiep', 'level': 'Trung binh', 'category': 'Ky nang mem', 'imageUrl': ''},
]
company_enrollments = [
    {'user_id': 2, 'course_ids': [10, 11]},
    {'user_id': 3, 'course_ids': [11, 12, 13]},
]

print("==================================================")
print("TEST CASE 1: COLD START (Fallback Weighted Average)")
print("==================================================")
result1 = e.recommend(
    user_profile=user,
    skill_scores=skill_scores,
    available_courses=courses,
    company_enrollments=company_enrollments,
    user_enrolled_ids=[],
    top_n=6
)

for r in result1['recommendations']:
    print("  [{}%] {} (neural={}) | badge={}".format(
        r['match_score'], r['title'], r.get('used_neural_model', False), r['badge']
    ))
    print("  layer_scores:", r['layer_scores'])
    for reason in r['reasons']:
        print("    -", reason)

print("\n==================================================")
print("TEST CASE 2: NEURAL MLP RECOMMENDER ACTIVE")
print("==================================================")
# User đã đăng ký học khóa 10 (Ky thuat Han co ban)
result2 = e.recommend(
    user_profile=user,
    skill_scores=skill_scores,
    available_courses=courses,
    company_enrollments=company_enrollments,
    user_enrolled_ids=[10],
    top_n=6
)

for r in result2['recommendations']:
    print("  [{}%] {} (neural={}) | badge={}".format(
        r['match_score'], r['title'], r.get('used_neural_model', False), r['badge']
    ))
    print("  layer_scores:", r['layer_scores'])
    for reason in r['reasons']:
        print("    -", reason)
print()
print("DONE - Test cases completed successfully.")

