
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0003_case'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='CaseVote',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('choice', models.CharField(choices=[('guilty', 'Guilty'), ('innocent', 'Innocent')], max_length=10)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('case', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='votes', to='core.case')),
                ('voter', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='case_votes', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'case_votes',
                'ordering': ['created_at'],
                'constraints': [models.UniqueConstraint(fields=('case', 'voter'), name='unique_vote_per_case')],
            },
        ),
    ]
