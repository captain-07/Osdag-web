from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0018_clear_field_state_project_inputs"),
    ]

    operations = [
        migrations.DeleteModel(
            name="OsiFile",
        ),
        migrations.RemoveField(
            model_name="project",
            name="outputs_json",
        ),
    ]
